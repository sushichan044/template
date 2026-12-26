import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    ignorePatterns: [
      "pnpm-lock.yaml",
      "CHANGELOG.md",
      // The Markdown formatter rewrites placeholders such as `__NAME__`.
      "packages/create/templates/**",
    ],
    jsdoc: {
      commentLineStrategy: "multiline",
    },
    sortImports: true,
  },
  lint: {
    // Checked in the projects they generate, where their dependencies resolve.
    ignorePatterns: ["packages/create/templates/**"],
    jsPlugins: ["vite-plus/oxlint-plugin"],
    categories: {
      correctness: "error",
      nursery: "error",
      perf: "error",
      pedantic: "error",
    },
    env: {
      node: true,
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    plugins: [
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
    ],
    rules: {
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
    },
    overrides: [
      {
        files: ["**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        rules: {
          // Vitest fixtures require an object-destructuring first parameter; allow `({}, use) => {}`.
          "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
        },
      },
    ],
  },
  test: {
    benchmark: {
      include: ["**/*.{bench,benchmark}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    },
    projects: [
      {
        test: {
          name: "create",
          include: ["packages/create/src/**/*.test.ts"],
        },
      },
    ],
    passWithNoTests: true,
    typecheck: {
      enabled: true,
    },
  },
});
