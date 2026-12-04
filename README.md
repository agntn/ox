# @agntn/ox

Shared oxlint and oxfmt configuration for agntn repositories.

## Install

Using Vite+? Install the config and let `vite-plus` carry the tools.

```sh
pnpm add -D @agntn/ox vite-plus
```

It already brings `oxlint`, `oxfmt` and type-aware linting. They don't need a second home.

Without Vite+, the tools are on you. `pnpm` never installs optional peers.

```sh
pnpm add -D @agntn/ox oxlint oxfmt oxlint-tsgolint
```

Your editor resolves `oxlint` and `oxfmt` from the repo's `node_modules/.bin`.
`oxlint-tsgolint` makes `options.typeAware` work there.

## Use

Spread the config into `vite.config.ts`:

```ts
// vite.config.ts
import oxfmt from "@agntn/ox/oxfmt";
import oxlint from "@agntn/ox/oxlint";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: { ...oxfmt, ignorePatterns: ["dist", "coverage"] },
  lint: { ...oxlint, rules: { ...oxlint.rules }, ignorePatterns: ["dist", "coverage"] },
});
```

Without Vite+, use these standalone configs:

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

When migrating, delete `.oxlintrc.json` and `.oxfmtrc.json`. Both tools refuse to
start with JSON and TypeScript configs in the same directory.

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
