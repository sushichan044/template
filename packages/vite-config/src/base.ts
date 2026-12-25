import type { UserConfig } from "vite-plus";

type LintConfig = NonNullable<UserConfig["lint"]>;

/**
 * Files that no formatter should touch.
 */
export const generatedFiles = ["pnpm-lock.yaml", "CHANGELOG.md"];

export const categories = {
  correctness: "error",
  nursery: "error",
  perf: "error",
} as const satisfies LintConfig["categories"];

export const options = {
  typeAware: true,
  typeCheck: true,
} as const satisfies LintConfig["options"];

export const plugins = [
  // https://oxc.rs/docs/guide/usage/linter/plugins.html#supported-plugins
  // enabled by default
  "eslint",
  "typescript",
  "unicorn",
  "oxc",

  // optional
  "import",
  "node",
  "promise",
  "vitest",
] as const satisfies LintConfig["plugins"];

export const rules = {
  eqeqeq: ["error", "always", { null: "ignore" }],
  "max-lines-per-function": "off",
  "no-inline-comments": "off",

  "typescript/array-type": ["error", { default: "array-simple" }],
  "typescript/consistent-type-assertions": "error",
  "typescript/consistent-type-imports": "error",
  "typescript/no-explicit-any": "error",
  "typescript/no-unnecessary-type-assertion": "error",
  "typescript/no-unnecessary-type-conversion": "error",
  "typescript/non-nullable-type-assertion-style": "error",
  "typescript/prefer-readonly-parameter-types": "off",

  "unicorn/custom-error-definition": "error",
  "unicorn/switch-case-braces": "error",

  "import/consistent-type-specifier-style": "error",
  "import/max-dependencies": "off",

  "node/no-path-concat": "error",

  "vite-plus/prefer-vite-plus-imports": "error",
} as const satisfies LintConfig["rules"];

export const testOverrides = [
  {
    files: ["**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    rules: {
      // Vitest fixtures require an object-destructuring first parameter; allow `({}, use) => {}`.
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
    },
  },
] satisfies LintConfig["overrides"];
