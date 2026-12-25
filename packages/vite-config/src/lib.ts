import type { UserConfig } from "vite-plus";

import { categories, generatedFiles, options, plugins, rules, testOverrides } from "./base.ts";

/**
 * Oxfmt settings.
 */
export const fmt = {
  ignorePatterns: [...generatedFiles],
  jsdoc: {
    commentLineStrategy: "multiline",
  },
  sortImports: true,
} satisfies UserConfig["fmt"];

/**
 * Oxlint settings for Node.js libraries.
 */
export const lint = {
  jsPlugins: ["vite-plus/oxlint-plugin"],
  categories,
  env: {
    node: true,
  },
  options,
  plugins: [...plugins],
  rules,
  overrides: [...testOverrides],
} satisfies UserConfig["lint"];

/**
 * `vp pack` settings for ESM-only libraries. Set `entry` in each project.
 */
export const pack = {
  attw: { level: "error", profile: "esm-only" },
  clean: true,
  dts: {
    generator: "tsgo",
  },
  fixedExtension: true,
  format: "esm",
  fromVite: true,
  minify: "dce-only",
  nodeProtocol: true,
  outDir: "dist",
  publint: true,
  sourcemap: false,
  treeshake: true,
  unused: true,
} satisfies UserConfig["pack"];

/**
 * Vitest settings.
 */
export const test = {
  benchmark: {
    include: ["**/*.{bench,benchmark}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
  },
  passWithNoTests: true,
  typecheck: {
    enabled: true,
  },
} satisfies UserConfig["test"];
