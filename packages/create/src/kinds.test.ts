import { expect, test } from "vite-plus/test";

import { detectKind } from "./kinds.ts";

const manifest = (dependencies: object, devDependencies: object = {}) =>
  JSON.stringify({ dependencies, devDependencies });

test.for([
  { expected: "go", files: { "go.mod": "module x" }, name: "go" },
  { expected: undefined, files: {}, name: "an empty directory" },
  {
    expected: "hono",
    files: { "package.json": manifest({ hono: "5", "react-router": "8" }) },
    name: "hono",
  },
  {
    expected: "spa",
    files: {
      "package.json": manifest({ "react-router": "8" }),
      "react-router.config.ts": "export default { ssr: false }",
    },
    name: "spa",
  },
  {
    expected: undefined,
    files: { "package.json": manifest({ "react-router": "8" }) },
    name: "a React Router app with SSR but no Hono",
  },
  {
    expected: "ts-monorepo",
    files: {
      "package.json": manifest({}, { "vite-plus": "1" }),
      "pnpm-workspace.yaml": "packages:\n  - packages/**\n",
    },
    name: "ts-monorepo",
  },
  {
    expected: "ts-lib",
    files: { "package.json": manifest({ hono: "5" }, { "vite-plus": "1" }) },
    name: "a library that uses Hono",
  },
  { expected: undefined, files: { "package.json": manifest({}) }, name: "an unrelated package" },
])("detects $name", ({ expected, files }) => {
  expect(detectKind(files)).toBe(expected);
});
