import { defineConfig } from "vite-plus";

import oxfmt from "./src/oxfmt.ts";
import oxlint from "./src/oxlint.ts";

/** ox lints and formats itself with the policy it ships, through the same Vite+ its consumers run. */
export default defineConfig({
  fmt: { ...oxfmt },
  lint: { ...oxlint, rules: { ...oxlint.rules } },
});
