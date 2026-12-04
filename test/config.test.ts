import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vite-plus/test";

import oxfmt from "../src/oxfmt.ts";
import oxlint from "../src/oxlint.ts";

const root = join(import.meta.dirname, "..");
const stagedDirectories = new Set<string>();

/** `vp test` sets VP_VERSION, which makes oxlint and oxfmt skip the staged rc file for a Vite+ config. */
const { VP_VERSION: _vitePlus, ...standaloneEnv } = process.env;

type EffectiveConfig = {
  options?: { typeAware?: boolean };
  rules: Record<string, unknown>;
};

type JsonRecord = Record<string, unknown>;

afterEach(() => {
  for (const directory of stagedDirectories) {
    rmSync(directory, { force: true, recursive: true });
  }
  stagedDirectories.clear();
});

/**
 * Writes a configuration into a throwaway directory, so the tools load it the
 * same way a consuming repository would.
 *
 * @param {string} name - Configuration file name to write.
 * @param {unknown} config - Configuration object to serialize.
 * @returns {string} Path of the directory holding the configuration.
 */
function stage(name: string, config: unknown): string {
  const directory = mkdtempSync(join(tmpdir(), "agntn-ox-"));
  stagedDirectories.add(directory);
  writeFileSync(join(directory, name), JSON.stringify(config));
  return directory;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEffectiveConfig(value: unknown): value is EffectiveConfig {
  if (!isRecord(value) || !isRecord(value.rules)) {
    return false;
  }
  if (value.options === undefined) {
    return true;
  }
  return (
    isRecord(value.options) &&
    (value.options.typeAware === undefined || typeof value.options.typeAware === "boolean")
  );
}

function parseEffectiveConfig(printed: string): EffectiveConfig {
  const effective: unknown = JSON.parse(printed);
  if (!isEffectiveConfig(effective)) {
    throw new TypeError("oxlint must print a configuration object with rules");
  }

  return effective;
}

function printOxlintConfig(cwd: string): EffectiveConfig {
  return parseEffectiveConfig(
    execFileSync(join(root, "node_modules/.bin/oxlint"), ["--print-config"], {
      cwd,
      env: standaloneEnv,
      encoding: "utf8",
      stdio: "pipe",
    }),
  );
}

describe("oxlint config", () => {
  it("survives a JSON round trip", () => {
    expect(JSON.parse(JSON.stringify(oxlint))).toEqual(oxlint);
  });

  it("is accepted by the installed oxlint", () => {
    const directory = stage(".oxlintrc.json", oxlint);

    expect(() =>
      execFileSync(join(root, "node_modules/.bin/oxlint"), ["--print-config"], {
        cwd: directory,
        env: standaloneEnv,
        stdio: "pipe",
      }),
    ).not.toThrow();
  });

  it("keeps rule options in the effective configuration", () => {
    const directory = stage(".oxlintrc.json", oxlint);
    const effective = printOxlintConfig(directory);

    expect(effective.rules["complexity"]).toEqual(["deny", [{ max: 9, variant: "classic" }]]);
  });

  it("allows two positional parameters plus options, not a fourth", () => {
    const directory = stage(".oxlintrc.json", {
      rules: { "max-params": oxlint.rules?.["max-params"] },
    });
    writeFileSync(
      join(directory, "sample.ts"),
      [
        "export const fits = (a: number, b: number, options: { c: number }) => a + b + options.c;",
        'export const tooMany = "x".replaceAll("x", (m: string, p: string, i: number, s: string) => m + p + i + s);',
        "",
      ].join("\n"),
    );

    const report = spawnSync(join(root, "node_modules/.bin/oxlint"), ["sample.ts"], {
      cwd: directory,
      env: standaloneEnv,
      encoding: "utf8",
    });

    expect(report.stdout.match(/eslint\(max-params\)/g)).toHaveLength(1);
    expect(report.stdout).toContain("too many parameters (4). Maximum allowed is 3");
  });

  it("hands the readonly allow list to a consumer without a guard", () => {
    const [, options] = oxlint.rules["typescript/prefer-readonly-parameter-types"];

    expect(options.allow).toContainEqual({ from: "file", name: "ToolResult" });
  });

  it("lets a function take the family ToolDefinition, not a lookalike", () => {
    const directory = stage(".oxlintrc.json", {
      options: { typeAware: true },
      plugins: ["typescript"],
      rules: {
        "typescript/prefer-readonly-parameter-types":
          oxlint.rules["typescript/prefer-readonly-parameter-types"],
      },
    });
    const definition = [
      "export interface ToolDefinition {",
      "  readonly name: string;",
      "  execute(input: unknown): Promise<unknown>;",
      "}",
      "",
    ].join("\n");
    for (const name of ["tools", "lookalike"]) {
      const packageDirectory = join(directory, "node_modules/@agntn", name);
      mkdirSync(packageDirectory, { recursive: true });
      writeFileSync(
        join(packageDirectory, "package.json"),
        JSON.stringify({ name: `@agntn/${name}`, types: "index.d.ts" }),
      );
      writeFileSync(join(packageDirectory, "index.d.ts"), definition);
    }
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { module: "nodenext", strict: true } }),
    );
    writeFileSync(
      join(directory, "sample.ts"),
      [
        'import type { ToolDefinition } from "@agntn/tools";',
        'import type { ToolDefinition as Lookalike } from "@agntn/lookalike";',
        "",
        "export const toolName = (tool: ToolDefinition): string => tool.name;",
        "export const lookalikeName = (tool: Lookalike): string => tool.name;",
        "",
      ].join("\n"),
    );

    const report = spawnSync(join(root, "node_modules/.bin/oxlint"), ["sample.ts"], {
      cwd: directory,
      env: standaloneEnv,
      encoding: "utf8",
    });

    expect(report.stdout.match(/prefer-readonly-parameter-types/g)).toHaveLength(1);
    expect(report.stdout).toContain("sample.ts:5:");
  });

  it("lets a function take the OMP Theme from either host layout, not a lookalike", () => {
    const directory = stage(".oxlintrc.json", {
      options: { typeAware: true },
      plugins: ["typescript"],
      rules: {
        "typescript/prefer-readonly-parameter-types":
          oxlint.rules["typescript/prefer-readonly-parameter-types"],
      },
    });
    const theme = "export interface Theme {\n  fg(color: string, text: string): string;\n}\n";
    const packages: Record<string, string> = {
      "@oh-my-pi/pi-coding-agent": theme.replace("interface", "declare class"),
      "@oh-my-pi/pi-tui": theme,
      "@oh-my-pi/omp-19": 'export type { Theme } from "@oh-my-pi/pi-tui";\n',
      "@agntn/lookalike": theme,
    };
    for (const [name, types] of Object.entries(packages)) {
      const packageDirectory = join(directory, "node_modules", name);
      mkdirSync(packageDirectory, { recursive: true });
      writeFileSync(
        join(packageDirectory, "package.json"),
        JSON.stringify({ name, types: "index.d.ts" }),
      );
      writeFileSync(join(packageDirectory, "index.d.ts"), types);
    }
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { module: "nodenext", strict: true } }),
    );
    writeFileSync(
      join(directory, "sample.ts"),
      [
        'import type { Theme as Omp18 } from "@oh-my-pi/pi-coding-agent";',
        'import type { Theme as Omp19 } from "@oh-my-pi/omp-19";',
        'import type { Theme as Lookalike } from "@agntn/lookalike";',
        "",
        'export const old = (theme: Omp18): string => theme.fg("accent", "old");',
        'export const current = (theme: Omp19): string => theme.fg("accent", "new");',
        'export const fake = (theme: Lookalike): string => theme.fg("accent", "fake");',
        "",
      ].join("\n"),
    );

    const report = spawnSync(join(root, "node_modules/.bin/oxlint"), ["sample.ts"], {
      cwd: directory,
      env: standaloneEnv,
      encoding: "utf8",
    });

    expect(report.stdout.match(/prefer-readonly-parameter-types/g)).toHaveLength(1);
    expect(report.stdout).toContain("sample.ts:7:");
  });

  it("lets a function loop over any Iterable, not a mutable Set", () => {
    const directory = stage(".oxlintrc.json", {
      options: { typeAware: true },
      plugins: ["typescript"],
      rules: {
        "typescript/prefer-readonly-parameter-types":
          oxlint.rules["typescript/prefer-readonly-parameter-types"],
      },
    });
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { module: "nodenext", strict: true, target: "esnext" } }),
    );
    writeFileSync(
      join(directory, "sample.ts"),
      [
        "export function total(values: Iterable<number>): number {",
        "  let sum = 0;",
        "  for (const value of values) sum += value;",
        "  return sum;",
        "}",
        "export const size = (values: Set<number>): number => values.size;",
        "",
      ].join("\n"),
    );

    const report = spawnSync(join(root, "node_modules/.bin/oxlint"), ["sample.ts"], {
      cwd: directory,
      env: standaloneEnv,
      encoding: "utf8",
    });

    expect(report.stdout.match(/prefer-readonly-parameter-types/g)).toHaveLength(1);
    expect(report.stdout).toContain("sample.ts:6:");
  });

  it("lets a helper await any Promise, not a mutable Map", () => {
    const directory = stage(".oxlintrc.json", {
      options: { typeAware: true },
      plugins: ["typescript"],
      rules: {
        "typescript/prefer-readonly-parameter-types":
          oxlint.rules["typescript/prefer-readonly-parameter-types"],
      },
    });
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { module: "nodenext", strict: true, target: "esnext" } }),
    );
    writeFileSync(
      join(directory, "sample.ts"),
      [
        "export async function settle(pending: Promise<number>): Promise<number> {",
        "  return (await pending) + 1;",
        "}",
        "export const later = (pending: Promise<string>): Promise<number> =>",
        "  pending.then((text) => text.length);",
        "export const size = (values: Map<string, number>): number => values.size;",
        "",
      ].join("\n"),
    );

    const report = spawnSync(join(root, "node_modules/.bin/oxlint"), ["sample.ts"], {
      cwd: directory,
      env: standaloneEnv,
      encoding: "utf8",
    });

    expect(report.stdout.match(/prefer-readonly-parameter-types/g)).toHaveLength(1);
    expect(report.stdout).toContain("sample.ts:6:");
  });

  it("uses the complete shared policy in this repository", () => {
    const effective = parseEffectiveConfig(
      execFileSync(join(root, "node_modules/.bin/vp"), ["lint", "--print-config"], {
        cwd: root,
        encoding: "utf8",
        stdio: "pipe",
      }),
    );

    expect(effective.options?.typeAware).toBe(true);
    expect(effective.rules["complexity"]).toEqual(["deny", [{ max: 9, variant: "classic" }]]);
  });
});

describe("oxfmt config", () => {
  it("survives a JSON round trip", () => {
    expect(JSON.parse(JSON.stringify(oxfmt))).toEqual(oxfmt);
  });

  it("is accepted by the installed oxfmt", () => {
    const directory = stage(".oxfmtrc.json", oxfmt);

    const formatted = execFileSync(
      join(root, "node_modules/.bin/oxfmt"),
      ["--stdin-filepath", "sample.ts"],
      {
        cwd: directory,
        env: standaloneEnv,
        encoding: "utf8",
        input: "const value = 1;\n",
        stdio: ["pipe", "pipe", "pipe"],
      },
    );

    expect(formatted.trim()).toBe("const value = 1;");
  });
});
