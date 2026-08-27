import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import oxfmt from "../src/oxfmt.ts";
import oxlint from "../src/oxlint.ts";

const root = join(import.meta.dirname, "..");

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
  writeFileSync(join(directory, name), JSON.stringify(config));
  return directory;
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
        stdio: "pipe",
      }),
    ).not.toThrow();
  });

  it("keeps rule options in the effective configuration", () => {
    const directory = stage(".oxlintrc.json", oxlint);

    const printed = execFileSync(join(root, "node_modules/.bin/oxlint"), ["--print-config"], {
      cwd: directory,
      encoding: "utf8",
      stdio: "pipe",
    });
    const effective = JSON.parse(printed) as { rules: Record<string, unknown> };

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
        encoding: "utf8",
        input: "const value = 1;\n",
        stdio: ["pipe", "pipe", "pipe"],
      },
    );

    expect(formatted.trim()).toBe("const value = 1;");
  });
});
