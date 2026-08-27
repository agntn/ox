# AGENTS.md

Keep AGENTS.md updated with project status.

## Status

- The shared oxlint policy is complete and verified: it mirrors the rule set that `_template` and `web` already run.
- The shared oxfmt policy ships empty on purpose — every repository currently formats on oxfmt defaults.
- The package is not published yet; no repository consumes it.

## Stack

- **Runtime**: Node.js 26 for development and release; >= 24 supported
- **Language**: TypeScript (strict)
- **Build**: obuild (zero-config ESM builder)
- **Test**: vitest
- **Lint**: oxlint + oxfmt, configured by this package's own sources
- **Typecheck**: tsc (native TypeScript 7)
- **Release**: changelogen
- **Package manager**: pnpm

## Scripts

- `pnpm dev` - stub build for development
- `pnpm build` - production build
- `pnpm test` - run tests once
- `pnpm test:watch` - run tests in watch mode
- `pnpm lint` - lint + format check
- `pnpm lint:fix` - auto-fix lint + format
- `pnpm typecheck` - type checking
- `pnpm release` - test, build, and release

## Structure

```
src/oxlint.ts    - shared oxlint policy
src/oxfmt.ts     - shared oxfmt policy
oxlint.config.ts - this repository lints itself with src/oxlint.ts
oxfmt.config.ts  - this repository formats itself with src/oxfmt.ts
test/            - tests
dist/            - build output (generated)
```

## Conventions

- ESM only (`"type": "module"`)
- Exports use `.d.mts` / `.mjs` extensions
- The published entrypoints must be JavaScript: Node refuses to strip types from `.ts` files under `node_modules`, so shipping sources directly breaks every consumer
- Configuration objects stay JSON-serializable and free of runtime dependencies; `oxlint` and `oxfmt` are imported for types only
- Strict TypeScript (all strict checks enabled)
- No `as any`, `@ts-ignore`, or `@ts-expect-error`

## Consumers

- Consuming repositories keep `oxlint`, `oxfmt` and `oxlint-tsgolint` as their own direct dev dependencies; package managers link only direct dependencies into `node_modules/.bin`, which the editor integration needs.
- `ignorePatterns` is the only setting expected to stay repository-local.
- Consumers compose by spreading, not through `extends`: oxlint 1.78.0 inherits rule severity through `extends` but drops rule options, in the JSON and TypeScript paths alike. Verified against `oxlint --print-config`.

## Contributions

- Pull requests and issues use short, freeform descriptions focused on why a change is needed or what went wrong.
