# AGENTS.md

Keep AGENTS.md updated with project status.

## Status

- The shared oxlint policy is complete and verified: it mirrors the rule set that `_template` and `web` already run.
- The shared oxfmt policy ships empty on purpose — every repository currently formats on oxfmt defaults.
- The packed artifact is verified in an isolated consumer against its runtime exports, declarations, tool loading and effective rule options.
- CI actions are immutable pins, and the tag workflow verifies the full package before OIDC publication.
- The package is not published yet; no repository consumes it. The first npm publish must be manual before npm can accept the trusted publisher.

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
- `pnpm test:package` - pack and verify the package in an isolated consumer
- `pnpm test:watch` - run tests in watch mode
- `pnpm lint` - lint + format check
- `pnpm lint:fix` - auto-fix lint + format
- `pnpm typecheck` - type checking
- `pnpm verify` - run every local release gate
- `pnpm release` - verify, update the changelog, commit, tag and push

## Structure

```
src/oxlint.ts     - shared oxlint policy
src/oxfmt.ts      - shared oxfmt policy
oxlint.config.ts  - this repository lints itself with src/oxlint.ts
oxfmt.config.ts   - this repository formats itself with src/oxfmt.ts
test/              - source-level tests
verify-package.ts - packed consumer verification
dist/              - build output (generated)
```

## Conventions

- ESM only (`"type": "module"`)
- Exports use `.d.mts` / `.mjs` extensions
- The published entrypoints must be JavaScript: Node refuses to strip types from `.ts` files under `node_modules`, so shipping sources directly breaks every consumer
- Configuration objects stay JSON-serializable and free of runtime dependencies; `oxlint` and `oxfmt` are imported for types only
- Strict TypeScript (all strict checks enabled)
- No `as any`, `@ts-ignore`, or `@ts-expect-error`

## Consumers

- Consuming repositories keep `oxlint`, `oxfmt` and `oxlint-tsgolint` as direct dev dependencies. The editor needs local `oxlint` and `oxfmt` binaries, while the explicit `oxlint-tsgolint` entry avoids relying on automatic peer installation.
- `ignorePatterns` is the only setting expected to stay repository-local.
- `prefer-readonly-parameter-types` lets through the lib types nobody can freeze: typed arrays, `DataView`, `AbortSignal`, `Headers`, `Request`, `Response`, `URL`, plus `ReadonlyMap` and `ReadonlySet`, which the rule calls mutable despite the name. Repositories drop their local copies of these after the next release.
- Consumers compose by spreading, not through `extends`: oxlint 1.78.0 inherits rule severity through `extends` but drops rule options, in the JSON and TypeScript paths alike. Verified against `oxlint --print-config`.

## Contributions

- Pull requests and issues use short, freeform descriptions focused on why a change is needed or what went wrong.
