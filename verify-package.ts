import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const root = import.meta.dirname;
const workspace = mkdtempSync(join(tmpdir(), "agntn-ox-consumer-"));
const dependencyNames = ["oxfmt", "oxlint", "oxlint-tsgolint", "typescript"] as const;

type DependencyName = (typeof dependencyNames)[number];
type DependencyVersions = Record<DependencyName, string>;
type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Vite+ ships its own oxlint and oxfmt, so a consumer on it should not be told to install them again.
 *
 * @param {Readonly<JsonRecord>} manifest - Packed package manifest.
 */
function assertOptionalPeers(manifest: Readonly<JsonRecord>): void {
  const meta = manifest.peerDependenciesMeta;
  for (const name of ["oxfmt", "oxlint", "oxlint-tsgolint"]) {
    assert.ok(
      isRecord(meta) && isRecord(meta[name]) && meta[name].optional === true,
      `${name} must be an optional peer`,
    );
  }
}

/**
 * Reads tool versions from the packed manifest, where `catalog:` is already resolved.
 *
 * @param {string} tarball - Packed tarball path.
 * @returns {DependencyVersions} Versions the consumer installs.
 */
function readDependencyVersions(tarball: string): DependencyVersions {
  const packed = execFileSync("tar", ["-xOf", tarball, "package/package.json"], {
    encoding: "utf8",
  });
  assert.doesNotMatch(packed, /"catalog:/, "the packed manifest must not leak catalog specifiers");

  const manifest: unknown = JSON.parse(packed);
  if (!isRecord(manifest)) {
    throw new TypeError("package.json must contain an object");
  }
  assertOptionalPeers(manifest);

  const dependencies = manifest.devDependencies;
  if (!isRecord(dependencies)) {
    throw new TypeError("package.json must contain devDependencies");
  }

  const readVersion = (name: DependencyName): string => {
    const version = dependencies[name];
    if (typeof version !== "string") {
      throw new TypeError(`package.json must pin ${name}`);
    }
    return version;
  };

  return {
    oxfmt: readVersion("oxfmt"),
    oxlint: readVersion("oxlint"),
    "oxlint-tsgolint": readVersion("oxlint-tsgolint"),
    typescript: readVersion("typescript"),
  };
}

function readEffectiveRules(value: string): JsonRecord {
  const effective: unknown = JSON.parse(value);
  if (
    !isRecord(effective) ||
    !isRecord(effective.options) ||
    effective.options.typeAware !== true ||
    !isRecord(effective.rules)
  ) {
    throw new TypeError("oxlint must print a type-aware configuration with rules");
  }

  return effective.rules;
}

try {
  execFileSync("pnpm", ["pack", "--pack-destination", workspace], {
    cwd: root,
    stdio: "inherit",
  });

  const tarballs = readdirSync(workspace).filter((name) => name.endsWith(".tgz"));
  assert.equal(tarballs.length, 1, "pnpm pack should produce exactly one tarball");
  const [tarballName] = tarballs;
  assert.ok(tarballName);

  const tarball = join(workspace, tarballName);
  const contents = execFileSync("tar", ["-tf", tarball], { encoding: "utf8" })
    .trim()
    .split("\n")
    .sort();

  assert.deepEqual(contents, [
    "package/LICENSE",
    "package/README.md",
    "package/dist/oxfmt.d.mts",
    "package/dist/oxfmt.mjs",
    "package/dist/oxlint.d.mts",
    "package/dist/oxlint.mjs",
    "package/package.json",
  ]);

  const versions = readDependencyVersions(tarball);
  writeFileSync(
    join(workspace, "package.json"),
    `${JSON.stringify(
      {
        private: true,
        type: "module",
        devDependencies: {
          "@agntn/ox": `file:${basename(tarball)}`,
          oxfmt: versions.oxfmt,
          oxlint: versions.oxlint,
          "oxlint-tsgolint": versions["oxlint-tsgolint"],
          typescript: versions.typescript,
        },
      },
      undefined,
      2,
    )}\n`,
  );
  writeFileSync(
    join(workspace, "tsconfig.json"),
    `${JSON.stringify(
      {
        compilerOptions: {
          module: "nodenext",
          moduleResolution: "nodenext",
          noEmit: true,
          strict: true,
          target: "esnext",
        },
        include: ["*.ts"],
      },
      undefined,
      2,
    )}\n`,
  );
  writeFileSync(
    join(workspace, "oxlint.config.ts"),
    `import { defineConfig } from "oxlint";\nimport oxlint from "@agntn/ox/oxlint";\n\nexport default defineConfig({ ...oxlint, rules: { ...oxlint.rules } });\n`,
  );
  writeFileSync(
    join(workspace, "oxfmt.config.ts"),
    `import { defineConfig } from "oxfmt";\nimport oxfmt from "@agntn/ox/oxfmt";\n\nexport default defineConfig({ ...oxfmt });\n`,
  );
  writeFileSync(
    join(workspace, "allow.ts"),
    [
      'import oxlint from "@agntn/ox/oxlint";',
      "",
      'const [, options] = oxlint.rules["typescript/prefer-readonly-parameter-types"];',
      'export const allow = [...options.allow, { from: "file", name: "Settings" }] as const;',
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(workspace, "sample.ts"),
    [
      "export function countBinaryInputs(signal: AbortSignal, bytes: Uint8Array, view: DataView): number {",
      "  return [signal, bytes, view].length;",
      "}",
      "",
      "export function countFetchInputs(headers: Headers, request: Request, response: Response): number {",
      "  return [headers, request, response].length;",
      "}",
      "",
      "export function countLookupInputs(",
      "  url: URL,",
      "  names: ReadonlyMap<string, string>,",
      "  tags: ReadonlySet<string>,",
      "): number {",
      "  return [url, names, tags].length;",
      "}",
      "",
      "export function countIterated(values: Iterable<string>): number {",
      "  return [...values].length;",
      "}",
      "",
      "export async function countAwaited(pending: Promise<readonly string[]>): Promise<number> {",
      "  return (await pending).length;",
      "}",
      "",
    ].join("\n"),
  );

  execFileSync(
    "pnpm",
    ["install", "--prefer-offline", "--ignore-scripts", "--no-frozen-lockfile"],
    {
      cwd: workspace,
      stdio: "inherit",
    },
  );
  execFileSync("pnpm", ["exec", "tsc", "--noEmit"], { cwd: workspace, stdio: "inherit" });
  execFileSync("pnpm", ["exec", "oxlint", "sample.ts"], {
    cwd: workspace,
    stdio: "inherit",
  });
  execFileSync("pnpm", ["exec", "oxfmt", "--check", "sample.ts"], {
    cwd: workspace,
    stdio: "inherit",
  });

  const printed = execFileSync("pnpm", ["exec", "oxlint", "--print-config"], {
    cwd: workspace,
    encoding: "utf8",
  });
  const rules = readEffectiveRules(printed);

  assert.deepEqual(rules.complexity, ["deny", [{ max: 9, variant: "classic" }]]);
  assert.deepEqual(rules["max-depth"], ["deny", [{ max: 4 }]]);
  assert.deepEqual(rules["max-params"], ["deny", [{ max: 3 }]]);
  assert.deepEqual(rules["typescript/prefer-nullish-coalescing"], [
    "deny",
    [{ ignorePrimitives: { string: true } }],
  ]);
  assert.deepEqual(rules["typescript/prefer-readonly-parameter-types"], [
    "deny",
    [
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
  ]);

  console.log("Package verification passed.");
} finally {
  rmSync(workspace, { force: true, recursive: true });
}
