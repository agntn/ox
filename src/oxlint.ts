import type { OxlintConfig } from "oxlint";

/**
 * Shared oxlint policy for `@agntn` repositories.
 *
 * Spread it, and keep only repository-local settings in the repository — in
 * practice that is `ignorePatterns` and nothing else:
 *
 * ```ts
 * import { defineConfig } from "oxlint";
 * import oxlint from "@agntn/ox/oxlint";
 *
 * export default defineConfig({
 *   ...oxlint,
 *   rules: { ...oxlint.rules },
 *   ignorePatterns: ["dist", "coverage"],
 * });
 * ```
 *
 * Do not reach for `extends`. As of oxlint 1.78.0 it inherits rule severity but
 * drops rule options, in both the JSON and the TypeScript configuration path:
 * `complexity` arrives as a bare `"deny"` and silently falls back to its
 * default threshold, and `prefer-readonly-parameter-types` loses its allow
 * list. Spreading composes the object before oxlint ever sees it, so the
 * options survive.
 *
 * Vite+ brings its own type-aware linting. Without it, `options.typeAware`
 * needs `oxlint-tsgolint` installed in the consuming repository.
 */
const config = {
  options: {
    typeAware: true,
  },
  plugins: ["jsdoc", "oxc", "typescript", "unicorn"],
  rules: {
    complexity: ["error", { max: 9, variant: "classic" }],
    eqeqeq: ["error", "always"],
    "max-depth": ["error", { max: 4 }],
    "max-params": ["error", { max: 3 }],
    "no-constructor-return": "error",
    "no-loop-func": "error",
    "no-self-compare": "error",
    "no-useless-return": "error",
    "no-warning-comments": "error",
    "sort-vars": "error",
    "symbol-description": "error",

    "jsdoc/require-param": "error",
    "jsdoc/require-param-description": "error",
    "jsdoc/require-param-name": "error",
    "jsdoc/require-returns": "error",
    "jsdoc/require-returns-description": "error",
    "jsdoc/require-returns-type": "error",
    "jsdoc/require-throws-type": "error",
    "jsdoc/require-yields-type": "error",

    "oxc/branches-sharing-code": "error",

    "typescript/no-mixed-enums": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/prefer-includes": "error",
    "typescript/prefer-nullish-coalescing": ["error", { ignorePrimitives: { string: true } }],
    "typescript/prefer-readonly-parameter-types": [
      "error",
      {
        allow: [
          { from: "file", name: "ToolResult" },
          {
            from: "lib",
            name: [
              "AbortSignal",
              "BigInt64Array",
              "BigUint64Array",
              "DataView",
              "Float16Array",
              "Float32Array",
              "Float64Array",
              "Headers",
              "Int16Array",
              "Int32Array",
              "Int8Array",
              "Iterable",
              "Promise",
              "ReadonlyMap",
              "ReadonlySet",
              "Request",
              "Response",
              "URL",
              "Uint16Array",
              "Uint32Array",
              "Uint8Array",
              "Uint8ClampedArray",
            ],
          },
          { from: "package", name: "ToolDefinition", package: "@agntn/tools" },
          {
            from: "package",
            name: "ExtensionAPI",
            package: "@earendil-works/pi-coding-agent",
          },
          {
            from: "package",
            name: ["ExtensionAPI", "Theme", "ToolDefinition"],
            package: "@oh-my-pi/pi-coding-agent",
          },
          { from: "package", name: "Theme", package: "@oh-my-pi/pi-tui" },
        ],
        ignoreInferredTypes: true,
      },
    ],
    "typescript/prefer-ts-expect-error": "error",
    "typescript/restrict-plus-operands": "error",

    "unicorn/consistent-assert": "error",
    "unicorn/escape-case": "error",
    "unicorn/new-for-builtins": "error",
    "unicorn/no-immediate-mutation": "error",
    "unicorn/no-instanceof-array": "error",
    "unicorn/no-new-buffer": "error",
    "unicorn/no-unnecessary-array-flat-depth": "error",
    "unicorn/no-unnecessary-array-splice-count": "error",
    "unicorn/no-unreadable-iife": "error",
    "unicorn/no-useless-promise-resolve-reject": "error",
    "unicorn/prefer-array-flat": "error",
    "unicorn/prefer-array-some": "error",
    "unicorn/prefer-at": "error",
    "unicorn/prefer-blob-reading-methods": "error",
    "unicorn/prefer-code-point": "error",
    "unicorn/prefer-date-now": "error",
    "unicorn/prefer-event-target": "error",
    "unicorn/prefer-import-meta-properties": "error",
    "unicorn/prefer-single-call": "error",
    "unicorn/prefer-string-replace-all": "error",
    "unicorn/prefer-string-slice": "error",
    "unicorn/prefer-top-level-await": "error",
    "unicorn/prefer-type-error": "error",
  },
} as const satisfies OxlintConfig;

export default config;
