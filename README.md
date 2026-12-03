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

Every push to main refreshes a draft release PR through
[uppt](https://github.com/danielroe/uppt), with versions and notes from
conventional commits since the last tag. Edit either in the PR, then merge it.

No local script pushing commits and tags from your machine. Much better.

The tag runs `pnpm verify`, packs, and stages the npm publish. The last word?
Approve it on npmjs.com with 2FA.
