import { defineConfig } from "vite-plus";

import { fmt, lint, test } from "./packages/vite-config/src/lib.ts";

export default defineConfig({
  fmt: {
    ...fmt,
    // The Markdown formatter rewrites placeholders such as `__NAME__`.
    ignorePatterns: [...fmt.ignorePatterns, "packages/create/templates/**"],
  },
  lint: {
    ...lint,
    // Checked in the projects they generate, where their dependencies resolve.
    ignorePatterns: ["packages/create/templates/**"],
    categories: { ...lint.categories, pedantic: "error" },
  },
  test: {
    ...test,
    projects: [
      {
        test: {
          name: "create",
          include: ["packages/create/src/**/*.test.ts"],
        },
      },
    ],
  },
});
