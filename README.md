# @agntn/ox

Shared oxlint and oxfmt configuration for agntn repositories.

## Install

```sh
pnpm add -D @agntn/ox oxlint oxfmt oxlint-tsgolint
```

Keep all three tools as direct dependencies. Editor integration resolves
`oxlint` and `oxfmt` from the consuming repository's `node_modules/.bin`, while
`oxlint-tsgolint` is what makes `options.typeAware` work. It is also a peer of
this package, but listing it directly keeps installs with automatic peer
resolution disabled working the same way.

## Use

```ts
// oxlint.config.ts
import { defineConfig } from "oxlint";
import oxlint from "@agntn/ox/oxlint";

export default defineConfig({
  ...oxlint,
  rules: { ...oxlint.rules },
  ignorePatterns: ["dist", "coverage"],
});
```

```ts
// oxfmt.config.ts
import { defineConfig } from "oxfmt";
import oxfmt from "@agntn/ox/oxfmt";

export default defineConfig({
  ...oxfmt,
  ignorePatterns: ["dist", "coverage"],
});
```

Delete `.oxlintrc.json` and `.oxfmtrc.json` when migrating. Both tools refuse to
start when a JSON and a TypeScript configuration sit in the same directory.

## What belongs where

`ignorePatterns` is the only setting that is genuinely repository-local; every
other decision belongs in this package, so that changing it once changes it
everywhere.

Compose by spreading, never through `extends`. As of oxlint 1.78.0 `extends`
inherits rule severity but drops rule options — `complexity: ["error", { max: 9 }]`
arrives as a bare `"deny"` and falls back to the default threshold, and
`prefer-readonly-parameter-types` loses its allow list. It happens in the JSON
path and the TypeScript path alike. Spreading composes the object in JavaScript,
before oxlint parses anything, so nothing is lost.

A repository-local key wins over the shared one, which is why local rules go in
as `rules: { ...oxlint.rules, "some-rule": "off" }` — spreading a bare `rules`
key would drop the shared set entirely.

## Why one package

oxc releases oxlint and oxfmt together, and every agntn repository bumps them in
lockstep. Two configuration packages would mean two update pull requests per
repository for versions that never move independently.

## Release

The first publish must be manual because npm only allows a trusted publisher to
be configured after the package exists. Run `pnpm publish --no-git-checks` for
`0.1.0`, configure `publish.yml` as the npm trusted publisher, then use
`pnpm release` for later versions. The release script runs the full verification,
updates the changelog, commits, tags and pushes; the tag triggers the OIDC
publish workflow.
