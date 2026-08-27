# @agntn/ox

Shared oxlint and oxfmt configuration for agntn repositories.

## Install

```sh
pnpm add -D @agntn/ox oxlint oxfmt oxlint-tsgolint
```

`oxlint` and `oxfmt` stay direct dependencies of the consuming repository on
purpose: package managers link only direct dependencies into
`node_modules/.bin`, and the editor integration resolves the binaries from
there. `oxlint-tsgolint` is what makes `options.typeAware` work — the
configuration alone does not pull it in.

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
