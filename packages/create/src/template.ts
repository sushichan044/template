import fs from "node:fs";
import path from "node:path";

import { createTemplate } from "bingo";
import * as v from "valibot";
import { parse } from "yaml";

import type { Kind } from "./kinds.ts";
import { detectionFiles, detectKind, layers } from "./kinds.ts";
import {
  mergeAgents,
  mergeMise,
  mergePackageJson,
  mergeTsconfig,
  mergeWorkspace,
} from "./merge.ts";
import { optionsSchema } from "./options.ts";

interface Directory {
  [name: string]: Directory | string;
}

type Files = ReadonlyMap<string, string>;

/**
 * Files that both the template and the project change. Everything else in `owned` is overwritten.
 */
const mergers = {
  "AGENTS.md": mergeAgents,
  "mise.toml": mergeMise,
  "package.json": mergePackageJson,
  "pnpm-workspace.yaml": mergeWorkspace,
  "tsconfig.json": mergeTsconfig,
} as const;

/**
 * The files of an existing project that the template reads.
 */
export const EXISTING_FILES = [
  ...new Set([...Object.keys(mergers), ...detectionFiles, "CLAUDE.md"]),
];

/**
 * Bingo only writes regular files, so the link is made by a script.
 */
const linkClaude = {
  commands: ["ln -sf AGENTS.md CLAUDE.md"],
  onFailSuggestion: "Run `ln -sf AGENTS.md CLAUDE.md`, which failed.",
  phase: 0,
};

/**
 * The project's own agent instructions, from `CLAUDE.md` when that is the only file with any.
 */
const readInstructions = (existing: Readonly<Record<string, string | undefined>>) => {
  const agents = existing["AGENTS.md"];
  const claude = existing["CLAUDE.md"];
  const own = claude?.trim() === "@AGENTS.md" ? undefined : claude;
  return {
    canLink: own === undefined || agents === undefined || own === agents,
    contents: agents ?? own,
  };
};

/**
 * Npm renames or drops these when it packs them, so they are stored with an underscore.
 */
const packedNames: Record<string, string> = {
  _gitignore: ".gitignore",
  _npmignore: ".npmignore",
  _npmrc: ".npmrc",
};

const templatesRoot = path.join(import.meta.dirname, "../templates");

const readLayers = (kind: Kind, part: "owned" | "starter"): Map<string, string> => {
  const files = new Map<string, string>();
  for (const layer of layers[kind]) {
    const root = path.join(templatesRoot, layer, part);
    const entries = fs.existsSync(root)
      ? fs.readdirSync(root, { recursive: true, withFileTypes: true })
      : [];
    for (const entry of entries) {
      if (entry.isFile()) {
        const name = packedNames[entry.name] ?? entry.name;
        const relative = path.relative(root, path.join(entry.parentPath, name));
        files.set(
          relative.split(path.sep).join("/"),
          fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8"),
        );
      }
    }
  }
  return files;
};

const toDirectory = (files: Files): Directory => {
  const root: Directory = {};
  for (const [file, contents] of files) {
    const names = file.split("/");
    const last = names.pop() ?? file;
    let parent = root;
    for (const name of names) {
      const child = parent[name];
      const next: Directory = typeof child === "object" ? child : {};
      parent[name] = next;
      parent = next;
    }
    parent[last] = contents;
  }
  return root;
};

interface RenderOptions {
  kind: Kind;
  name?: string | undefined;
  owner: string;
  repository: string;
}

const render = (
  files: Files,
  { kind, name, owner, repository }: RenderOptions,
  versions: Readonly<Record<string, string>> = {},
): Map<string, string> => {
  const values: Record<string, string> = {
    __BUILD_COMMAND__: kind === "ts-monorepo" ? "vp run build" : "vp pack",
    __NAME__: name ?? repository,
    __OWNER__: owner,
    __REPOSITORY__: repository,
    ...versions,
  };
  return new Map(
    Array.from(files, ([file, contents]) => [
      file,
      contents.replaceAll(/__[A-Z]+(?:_[A-Z]+)*__/gu, (token) => values[token] ?? token),
    ]),
  );
};

const workspaceSchema = v.object({
  catalogs: v.object({ dev: v.object({ "vite-plus": v.string() }) }),
});

const playwrightSchema = v.object({
  devDependencies: v.optional(v.object({ playwright: v.optional(v.string()) })),
});

/**
 * Versions that files outside the package manager have to repeat. Reading them from what the
 * project resolves keeps them from drifting apart.
 */
const readVersions = (files: Files): Record<string, string> => {
  const workspace = files.get("pnpm-workspace.yaml");
  const manifest = files.get("package.json");
  if (workspace === undefined || manifest === undefined) {
    return {};
  }
  const { catalogs } = v.parse(workspaceSchema, parse(workspace));
  const { devDependencies } = v.parse(playwrightSchema, JSON.parse(manifest));
  return {
    __PLAYWRIGHT_VERSION__: devDependencies?.playwright?.replace(/^[\^~]/u, "") ?? "",
    __VITE_PLUS_VERSION__: catalogs.dev["vite-plus"],
  };
};

const packageJsonSchema = v.looseObject({
  name: v.optional(v.string()),
  repository: v.optional(v.union([v.string(), v.looseObject({ url: v.string() })])),
});

/**
 * Reads the owner and the name from a GitHub URL or a Go module path.
 */
export const parseRepository = (url: string): { owner?: string; repository?: string } => {
  const match =
    /github(?:\.com[/:]|:)(?<owner>[^/\s]+)\/(?<repository>[^/#\s]+?)(?:\.git)?(?:[/#\s]|$)/u.exec(
      url,
    );
  const { owner, repository } = match?.groups ?? {};
  return owner !== undefined && repository !== undefined ? { owner, repository } : {};
};

const inferNames = (files: Readonly<Record<string, string>>) => {
  const manifest = files["package.json"];
  if (manifest === undefined) {
    return parseRepository(files["go.mod"] ?? "");
  }
  const { name, repository } = v.parse(packageJsonSchema, JSON.parse(manifest));
  const url = typeof repository === "string" ? repository : repository?.url;
  return { ...parseRepository(url ?? ""), name };
};

export default createTemplate({
  about: {
    description: "Starts and updates TypeScript, Cloudflare and Go repositories.",
    name: "@sushichan044/create",
  },
  options: optionsSchema.shape,
  prepare({ files }) {
    const existing: Record<string, string> = {};
    for (const file of EXISTING_FILES) {
      const entry = files?.[file];
      const contents = Array.isArray(entry) ? entry[0] : entry;
      if (typeof contents === "string") {
        existing[file] = contents;
      }
    }
    if (Object.keys(existing).length === 0) {
      return {};
    }
    return { ...inferNames(existing), existing, kind: detectKind(existing) };
  },
  produce({ options }) {
    const { existing = {}, kind } = options;
    const files = readLayers(kind, "owned");
    const { canLink, contents: instructions } = readInstructions(existing);
    for (const [file, merge] of Object.entries(mergers)) {
      const current = file === "AGENTS.md" ? instructions : existing[file];
      const template = files.get(file);
      // `mise.toml` repeats the version of Vite+, so it is merged after rendering.
      if (current !== undefined && template !== undefined && file !== "mise.toml") {
        files.set(file, merge(current, template));
      }
    }
    const rendered = render(files, options, readVersions(files));
    const [currentMise, templateMise] = [existing["mise.toml"], rendered.get("mise.toml")];
    if (currentMise !== undefined && templateMise !== undefined) {
      rendered.set("mise.toml", mergeMise(currentMise, templateMise));
    }
    return {
      files: toDirectory(rendered),
      ...(canLink
        ? { scripts: [linkClaude] }
        : {
            suggestions: [
              "`CLAUDE.md` differs from `AGENTS.md`, so it was kept. Move what you need to `AGENTS.md` and run `ln -sf AGENTS.md CLAUDE.md`.",
            ],
          }),
    };
  },
  setup({ options }) {
    const files = readLayers(options.kind, "starter");
    return {
      files: toDirectory(render(files, options)),
      suggestions: files.has("skills-lock.json")
        ? ["Run `npx skills install` to install the agent skills."]
        : [],
    };
  },
});
