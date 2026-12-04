# AGENTS.md

Keep AGENTS.md updated with project status.

## Status

- The shared oxlint policy is complete and verified: it mirrors the rule set that `_template` and `web` already run.
- The shared oxfmt policy ships empty on purpose — every repository currently formats on oxfmt defaults.
- The packed artifact is verified in an isolated consumer against its runtime exports, declarations, tool loading and effective rule options.
- CI actions are immutable pins, and the release workflow verifies the full package on the tag before the staged OIDC publish.
- 0.1.0 is on npm. Later versions come from the uppt release PR that every push to `main` refreshes.

## Stack

- **Runtime**: Node.js >= 26
- **Language**: TypeScript (strict)
- **Build**: obuild (zero-config ESM builder)
- **Test**: Vite+ (`vp test`)
- **Lint**: Vite+ (`vp lint`, `vp fmt`), configured by this package's own sources
- **Typecheck**: tsc (native TypeScript 7)
- **Release**: uppt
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

## Structure

```
src/oxlint.ts     - shared oxlint policy
src/oxfmt.ts      - shared oxfmt policy
vite.config.ts    - this repository lints and formats itself with src/oxlint.ts and src/oxfmt.ts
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

- All three tool peers are optional, because a Vite+ consumer gets `oxlint`, `oxfmt` and type-aware linting from `vite-plus` alone. A consumer on standalone `oxlint` keeps `oxlint`, `oxfmt` and `oxlint-tsgolint` as direct dev dependencies: the editor needs local binaries, and pnpm never auto-installs an optional peer.
- `ignorePatterns` is the only setting expected to stay repository-local.
- `prefer-readonly-parameter-types` lets through the lib types nobody can freeze: typed arrays, `DataView`, `AbortSignal`, `Headers`, `Request`, `Response`, `URL`, plus `ReadonlyMap` and `ReadonlySet`, which the rule calls mutable despite the name. `Iterable` is in too: the rule counts `[Symbol.iterator]` as a way to mutate, though a `for...of` loop changes nothing. So is `Promise`, which a helper can only await or chain. Repositories drop their local copies of these after the next release.
- Consumers compose by spreading, not through `extends`: oxlint 1.78.0 inherits rule severity through `extends` but drops rule options, in the JSON and TypeScript paths alike. Verified against `oxlint --print-config`.

## Contributions

- Pull requests and issues use short, freeform descriptions focused on why a change is needed or what went wrong.
