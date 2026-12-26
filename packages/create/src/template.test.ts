import fs from "node:fs";
import path from "node:path";

import { produceTemplate } from "bingo";
import { assert, describe, expect, test } from "vite-plus/test";
import { parse } from "yaml";

import type { Kind } from "./kinds.ts";
import { kinds } from "./kinds.ts";
import template, { parseRepository } from "./template.ts";

const produce = async (kind: Kind, mode: "setup" | "transition") => {
  const { files } = await produceTemplate(template, {
    mode,
    offline: true,
    options: { kind, owner: "me", repository: "my-repo" },
  });
  assert(files);
  return files;
};

test.for(kinds)("%s leaves no placeholder behind", async (kind) => {
  expect(JSON.stringify(await produce(kind, "setup"))).not.toMatch(
    /__(?:BUILD_COMMAND|NAME|OWNER|PLAYWRIGHT_VERSION|REPOSITORY|VITE_PLUS_VERSION)__/u,
  );
});

test.for([
  { file: "vite.config.ts", kind: "ts-lib" },
  { file: "app", kind: "spa" },
  { file: "server", kind: "hono" },
  { file: "main.go", kind: "go" },
] as const)("$kind writes $file only to a new project", async ({ file, kind }) => {
  expect(await produce(kind, "setup")).toHaveProperty([file]);
  expect(await produce(kind, "transition")).not.toHaveProperty([file]);
});

describe("CLAUDE.md", () => {
  const link = { commands: ["ln -sf AGENTS.md CLAUDE.md"] };
  const transition = (existing: Record<string, string>) =>
    produceTemplate(template, {
      mode: "transition",
      offline: true,
      options: { existing, kind: "go", owner: "me", repository: "my-repo" },
    });

  test.for(kinds)("links to AGENTS.md in %s", async (kind) => {
    const { files, scripts } = await produceTemplate(template, {
      mode: "setup",
      offline: true,
      options: { kind, owner: "me", repository: "my-repo" },
    });
    expect(files).toHaveProperty(["AGENTS.md"]);
    expect(files).not.toHaveProperty(["CLAUDE.md"]);
    expect(scripts).toMatchObject([link]);
  });

  test.for([
    { existing: { "AGENTS.md": "mine" } as Record<string, string>, name: "is missing" },
    { existing: { "AGENTS.md": "mine", "CLAUDE.md": "mine" }, name: "is the same" },
    { existing: { "AGENTS.md": "mine", "CLAUDE.md": "@AGENTS.md\n" }, name: "imports AGENTS.md" },
    { existing: { "CLAUDE.md": "mine" }, name: "is the only file" },
  ])("links and keeps the instructions when it $name", async ({ existing }) => {
    const { files, scripts } = await transition(existing);
    expect(files).toHaveProperty(["AGENTS.md"], "mine");
    expect(scripts).toMatchObject([link]);
  });

  test("is kept when it has instructions of its own", async () => {
    const { scripts, suggestions } = await transition({ "AGENTS.md": "a", "CLAUDE.md": "b" });
    expect(scripts).toBeUndefined();
    expect(suggestions).toHaveLength(1);
  });
});

test.for([
  { expected: { owner: "me", repository: "x" }, url: "git+https://github.com/me/x.git" },
  { expected: { owner: "me", repository: "x.dev" }, url: "git@github.com:me/x.dev.git" },
  { expected: { owner: "me", repository: "x" }, url: "module github.com/me/x\n\ngo 1.27.0\n" },
  { expected: {}, url: "https://example.com/me/x" },
])("parseRepository reads $url", ({ expected, url }) => {
  expect(parseRepository(url)).toStrictEqual(expected);
});

describe("versions agree across templates", () => {
  const root = path.join(import.meta.dirname, "../templates");
  const read = (names: RegExp) =>
    fs
      .readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => names.test(file))
      .map((file) => fs.readFileSync(path.join(root, file), "utf8"));

  /**
   * Returns the names that have more than one version.
   */
  const conflicts = (pins: ReadonlyArray<readonly [string, string]>) => {
    const versions = new Map<string, Set<string>>();
    for (const [name, version] of pins) {
      versions.set(name, (versions.get(name) ?? new Set()).add(version));
    }
    return [...versions].filter(([, pinned]) => pinned.size > 1);
  };

  test("catalogs", () => {
    const pins = read(/pnpm-workspace\.yaml$/u).flatMap((contents) => {
      const { catalogs } = parse(contents) as { catalogs: { dev: Record<string, string> } };
      return Object.entries(catalogs.dev);
    });
    expect(conflicts(pins)).toStrictEqual([]);
  });

  test("dependencies", () => {
    const pins = read(/package\.json$/u).flatMap((contents) => {
      const manifest = JSON.parse(contents) as Record<string, Record<string, string> | undefined>;
      return Object.entries({ ...manifest["dependencies"], ...manifest["devDependencies"] });
    });
    expect(conflicts(pins)).toStrictEqual([]);
  });

  test("actions", () => {
    const pins = read(/\.yml$/u).flatMap((contents) =>
      Array.from(
        contents.matchAll(/uses: ([^.\s][^@\s]*)@(\S+)/gu),
        ([, name, ref]) => [String(name), String(ref)] as const,
      ),
    );
    expect(pins).not.toHaveLength(0);
    expect(conflicts(pins)).toStrictEqual([]);
  });
});
