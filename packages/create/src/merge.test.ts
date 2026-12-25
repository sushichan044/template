import { describe, expect, test } from "vite-plus/test";

import {
  mergeAgents,
  mergeMise,
  mergePackageJson,
  mergeTsconfig,
  mergeWorkspace,
  pickNewer,
} from "./merge.ts";

test.for([
  { current: "1.7.0", expected: "1.11.0", name: "upgrades", template: "1.11.0" },
  { current: "2.0.0", expected: "2.0.0", name: "does not downgrade", template: "1.11.0" },
  {
    current: "npm:@scope/core@8.5.0",
    expected: "npm:@scope/core@8.5.0",
    name: "reads npm aliases",
    template: "npm:@scope/core@8.4.4000",
  },
  { current: "^6.4.0", expected: "^6.4.0", name: "reads ranges", template: "^6.3.1" },
  {
    current: "file:../local",
    expected: "file:../local",
    name: "keeps specs without a version",
    template: "1.0.0",
  },
  {
    current: "7.0.0-dev.1",
    expected: "7.0.0",
    name: "upgrades from a prerelease",
    template: "7.0.0",
  },
])("pickNewer $name", ({ current, expected, template }) => {
  expect(pickNewer(current, template)).toBe(expected);
});

describe("mergePackageJson", () => {
  test("keeps the project's fields and updates the template's tools", () => {
    const merged: unknown = JSON.parse(
      mergePackageJson(
        JSON.stringify({
          name: "mine",
          scripts: { build: "custom" },
          dependencies: { zod: "4.0.0" },
          devDependencies: { uuid: "14.0.0", "vite-plus": "1.0.0" },
          packageManager: "pnpm@11.4.0",
        }),
        JSON.stringify({
          name: "__NAME__",
          scripts: { build: "vp pack", prepublishOnly: "vp pack" },
          devDependencies: { "vite-plus": "catalog:dev", zod: "catalog:dev" },
          packageManager: "pnpm@12.29.0",
        }),
      ),
    );
    expect(merged).toStrictEqual({
      name: "mine",
      scripts: { build: "custom", prepublishOnly: "vp pack" },
      dependencies: { zod: "4.0.0" },
      devDependencies: { uuid: "14.0.0", "vite-plus": "catalog:dev" },
      packageManager: "pnpm@12.29.0",
    });
  });
});

test("mergeTsconfig keeps the project's plugins", () => {
  const merged: unknown = JSON.parse(
    mergeTsconfig(
      JSON.stringify({ compilerOptions: { plugins: [{ name: "x" }] } }),
      JSON.stringify({ compilerOptions: { module: "preserve" } }),
    ),
  );
  expect(merged).toStrictEqual({
    compilerOptions: { module: "preserve", plugins: [{ name: "x" }] },
  });
});

test("mergeWorkspace keeps comments and extra entries", () => {
  const merged = mergeWorkspace(
    "# mine\ncatalogs:\n  dev:\n    extra: 1.0.0\n    vite-plus: 1.7.0\n",
    "catalogs:\n  dev:\n    vite-plus: 1.11.0\noverrides:\n  vite@*: catalog:dev\n",
  );
  expect(merged).toBe(
    "# mine\ncatalogs:\n  dev:\n    extra: 1.0.0\n    vite-plus: 1.11.0\noverrides:\n  vite@*: catalog:dev\n",
  );
});

describe("what an existing package.json gains", () => {
  const merge = (current: object, template: object): unknown =>
    JSON.parse(mergePackageJson(JSON.stringify(current), JSON.stringify(template)));

  test("does not make a published package private", () => {
    expect(merge({ name: "mine" }, { private: true, type: "module" })).toStrictEqual({
      name: "mine",
      type: "module",
      devDependencies: {},
    });
  });

  test("does not add back packages that the project removed", () => {
    const merged = merge(
      { dependencies: { react: "19.0.0" } },
      {
        dependencies: { "better-auth": "1.0.0", react: "19.3.1" },
        devDependencies: { "drizzle-kit": "1.0.0", typescript: "catalog:dev" },
      },
    );
    expect(merged).toStrictEqual({
      dependencies: { react: "19.3.1" },
      devDependencies: { typescript: "catalog:dev" },
    });
  });
});

test("mergeMise keeps the project's own tools", () => {
  expect(
    mergeMise(
      '[tools]\nnode = "26"\nvite-plus = { version = "1.0.0", postinstall = "x" }\n',
      '[tools]\nvite-plus = { version = "1.11.1" }\n',
    ),
  ).toBe('[tools]\nnode = "26"\nvite-plus = { version = "1.11.1", postinstall = "x" }\n');
});

describe("mergeAgents", () => {
  const template = "# AGENTS.md\n<!--VITE PLUS START-->\nnew\n<!--VITE PLUS END-->\n";

  test("replaces only the Vite+ section", () => {
    const current = "# Mine\n<!--VITE PLUS START-->\nold\n<!--VITE PLUS END-->\nrest\n";
    expect(mergeAgents(current, template)).toBe(
      "# Mine\n<!--VITE PLUS START-->\nnew\n<!--VITE PLUS END-->\nrest\n",
    );
  });

  test("appends the section when it is missing", () => {
    expect(mergeAgents("# Mine\n", template)).toBe(
      "# Mine\n\n<!--VITE PLUS START-->\nnew\n<!--VITE PLUS END-->\n",
    );
  });
});
