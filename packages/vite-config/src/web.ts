import type { UserConfig } from "vite-plus";

import { categories, options, plugins, rules, testOverrides } from "./base.ts";

/**
 * Files that agent skills bring in.
 */
const skills = ".agents/skills/**";

/**
 * Oxfmt settings for React Router apps that use Tailwind CSS.
 */
export const fmt = {
  ignorePatterns: [skills, ".cloudflare/types/**", "pnpm-lock.yaml"],
  jsdoc: {
    commentLineStrategy: "multiline",
  },
  sortImports: true,
  sortTailwindcss: {
    stylesheet: "./app/app.css",
  },
} satisfies UserConfig["fmt"];

/**
 * Oxlint settings for React Router apps. Set `env` for each directory in the project.
 */
export const lint = {
  ignorePatterns: [skills],
  jsPlugins: ["vite-plus/oxlint-plugin"],
  categories: { ...categories, pedantic: "error" },
  options,
  plugins: [...plugins, "react", "jsx-a11y"],
  rules: {
    ...rules,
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
  },
  overrides: [...testOverrides],
} satisfies UserConfig["lint"];
