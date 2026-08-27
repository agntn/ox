import type { OxfmtConfig } from "oxfmt";

/**
 * Shared oxfmt policy for `@agntn` repositories.
 *
 * Every repository currently formats on oxfmt defaults, so this is empty on
 * purpose. It ships anyway: the first shared formatting decision then lands
 * here once instead of in every repository separately.
 *
 * ```ts
 * import { defineConfig } from "oxfmt";
 * import oxfmt from "@agntn/ox/oxfmt";
 *
 * export default defineConfig({ ...oxfmt, ignorePatterns: ["dist", "coverage"] });
 * ```
 *
 * oxfmt has no `extends`, so consumers spread the object. Spreading also means
 * a repository-local key silently wins over the shared one — keep the local
 * side down to `ignorePatterns`.
 */
const config: OxfmtConfig = {};

export default config;
