import { defineConfig } from "oxlint";

import oxlint from "./src/oxlint.ts";

export default defineConfig({ ...oxlint, rules: { ...oxlint.rules } });
