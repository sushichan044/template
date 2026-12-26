import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import type { ReactCompilerOptions } from "@vitejs/plugin-react";
import react from "@vitejs/plugin-react";
import Icons from "unplugin-icons/vite";
import devtoolsJson from "vite-plugin-devtools-json";
import type { Plugin } from "vite-plus";
import { defineConfig, lazyPlugins } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

import { PROD } from "./dev/constants.ts";
import { configureLocalNetwork, configureSourcemapPerEnvironment } from "./dev/vite-plugin";

const reactCompiler = (compiler: ReactCompilerOptions): Plugin[] =>
  react({ compiler }).filter((plugin) => plugin.name === "vite:react-compiler");

export default defineConfig((env) => ({
  fmt: {
    ignorePatterns: [
      ".agents/skills/**",
      ".cloudflare/types/**",
      "pnpm-lock.yaml",
      "shared/db/migrations/**",
    ],
    jsdoc: {
      commentLineStrategy: "multiline",
    },
    sortImports: true,
    sortTailwindcss: {
      stylesheet: "./app/app.css",
    },
  },

  lint: {
    ignorePatterns: [
      ".agents/skills/**",

      // No tsconfig `include` lists this file; `.types/*-env.d.ts` only pulls it in via triple-slash references.
      // The type-aware checker therefore checks it in an inferred program without `skipLibCheck` and with the DOM lib.
      // Its Workers globals then clash with DOM and report hundreds of TS2300 "Duplicate identifier" errors.
      ".cloudflare/types/index.d.ts",
    ],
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
      {
        // Browser: React app and browser tests.
        files: ["app/**", "test/**", "**/*.browser.test.{ts,tsx}"],
        env: { browser: true },
      },
      {
        // Cloudflare Workers: Hono server, shared code and React Router SSR-only modules.
        // oxlint has no Workers env (`worker` means Web Workers), so use the common subset.
        // Workers-specific globals are covered by `.cloudflare/types` via the type checker.
        files: ["server/**", "shared/**", "app/**/*.server.*", "app/**/.server/**"],
        env: { browser: false, "shared-node-browser": true },
      },
      {
        // Shared code that is also bundled into the browser.
        files: ["shared/auth/client.ts"],
        env: { browser: true, "shared-node-browser": false },
      },
      {
        // Node: tooling, config files and node tests.
        files: ["dev/**", "*.config.ts", "**/*.node.test.{ts,tsx}"],
        env: { browser: false, node: true },
      },
      {
        files: ["**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        rules: {
          // Vitest fixtures require an object-destructuring first parameter; allow `({}, use) => {}`.
          "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
        },
      },
    ],
  },

  plugins: lazyPlugins(() => [
    configureLocalNetwork(),
    configureSourcemapPerEnvironment({
      ssr: {
        build: "hidden",
        serve: true,
      },
    }),

    env.mode !== "test" && cloudflare(),
    reactRouter(),
    reactCompiler({
      panicThreshold: env.command === "build" ? "critical_errors" : "none",
    }),

    Icons({
      compiler: "jsx",
      jsx: "react",
    }),
    devtoolsJson(),
    tailwindcss(),
  ]),

  test: {
    passWithNoTests: true,
    projects: [
      {
        test: {
          environment: "node",
          include: ["**/*.node.test.{ts,tsx}"],
          name: "node",
          server: {
            deps: {
              // Better Auth telemetry imports ESM files with directory specifiers.
              inline: ["better-auth", /@better-auth\//u, /@opentelemetry\//u],
            },
          },
        },
      },
      {
        test: {
          browser: {
            enabled: true,
            headless: true,
            // https://vitest.dev/guide/browser/playwright
            instances: [{ browser: "chromium" }],
            provider: playwright(),
          },
          include: ["**/*.browser.test.{ts,tsx}"],
          name: "browser",
          setupFiles: ["./test/setup-react-browser.ts"],
        },
      },
    ],
  },

  run: {
    tasks: {
      dev: {
        command: ["cf dev"],
        dependsOn: ["generate", "db:migrate:local"],
      },

      build: {
        command: "cf build",
        dependsOn: ["generate"],
      },

      knip: {
        command: "knip",
        dependsOn: ["generate:types"],
      },

      generate: {
        command: ["echo 'generate completed'"],
        dependsOn: ["generate:types", "generate:auth", "generate:db"],
      },

      "generate:types": {
        command: ["cf workers types", "react-router typegen"],
      },

      "generate:auth": {
        command: [
          "auth generate --config dev/auth.ts --output shared/db/auth-schema.ts -y",
          "vp check --fix shared/db/auth-schema.ts",
        ],
      },

      "generate:db": {
        command: ["drizzle-kit generate"],
        dependsOn: ["generate:auth"],
      },

      "db:migrate": {
        command: [
          `cf d1 migrations apply ${PROD.d1.databaseId} --local --dir shared/db/migrations --pattern "shared/db/migrations/**/migration.sql"`,
        ],
      },

      "db:migrate:prod": {
        command: [
          `cf d1 migrations apply ${PROD.d1.databaseId} --dir shared/db/migrations --pattern "shared/db/migrations/**/migration.sql"`,
        ],
      },
    },
  },
}));
