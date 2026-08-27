import { defineBuildConfig } from "obuild/config";

export default defineBuildConfig({
  entries: [
    {
      type: "bundle",
      input: ["./src/oxlint.ts", "./src/oxfmt.ts"],
    },
  ],
});
