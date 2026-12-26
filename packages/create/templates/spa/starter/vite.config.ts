import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig(({ command, mode }) => ({
  fmt: {
    ignorePatterns: [".agents/skills/**", ".cloudflare/types/**", "pnpm-lock.yaml"],
    jsdoc: {
      commentLineStrategy: "multiline",
    },
    sortImports: true,
    sortTailwindcss: {
      stylesheet: "./app/app.css",
    },
  },
  lint: {
    ignorePatterns: [".agents/skills/**"],
    jsPlugins: ["vite-plus/oxlint-plugin"],
    categories: {
      correctness: "error",
      nursery: "error",
      perf: "error",
      pedantic: "error",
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
      "react",
      "jsx-a11y",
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
      "typescript/only-throw-error": [
        "error",
        {
          allow: [
            { from: "lib", name: "Response" },
            { from: "file", name: "Response" },
            { from: "package", name: "DataWithResponseInit", package: "react-router" },
          ],
        },
      ],
      "typescript/prefer-readonly-parameter-types": "off",

      "unicorn/custom-error-definition": "error",
      "unicorn/switch-case-braces": "error",

      "import/consistent-type-specifier-style": "error",
      "import/max-dependencies": "off",

      "node/no-path-concat": "error",

      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      { files: ["app/**"], env: { browser: true } },
      { files: ["*.config.ts", "**/*.node.test.{ts,tsx}"], env: { node: true } },
      {
        files: ["**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        rules: {
          // Vitest fixtures require an object-destructuring first parameter; allow `({}, use) => {}`.
          "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
        },
      },
    ],
  },
  plugins: [
    mode !== "test" && reactRouter(),
    react({
      compiler: { panicThreshold: command === "build" ? "critical_errors" : "none" },
    }).filter((plugin) => plugin.name === "vite:react-compiler"),
    tailwindcss(),
  ],
  test: { passWithNoTests: true },
  run: {
    tasks: {
      generate: { command: "react-router typegen" },
    },
  },
}));
