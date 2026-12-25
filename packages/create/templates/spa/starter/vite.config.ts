import { reactRouter } from "@react-router/dev/vite";
import { fmt, lint } from "@sushichan044/vite-config/web";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig(({ command, mode }) => ({
  fmt,
  lint: {
    ...lint,
    overrides: [
      { files: ["app/**"], env: { browser: true } },
      { files: ["*.config.ts", "**/*.node.test.{ts,tsx}"], env: { node: true } },
      ...lint.overrides,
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
