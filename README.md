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
  extends: [oxlint],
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

oxlint merges `extends` first to last, so a repository-local rule wins over the
shared one. oxfmt has no `extends` — consumers spread the object, and a local
key wins the same way.

## Why one package

oxc releases oxlint and oxfmt together, and every agntn repository bumps them in
lockstep. Two configuration packages would mean two update pull requests per
repository for versions that never move independently.
