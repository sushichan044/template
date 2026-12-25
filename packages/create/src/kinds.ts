import * as v from "valibot";
import { parse } from "yaml";

export const kinds = ["ts-lib", "ts-monorepo", "spa", "hono", "go"] as const;

export type Kind = (typeof kinds)[number];

/**
 * Directories in `templates/` that make up each kind. Later ones replace files of earlier ones.
 */
export const layers: Record<Kind, readonly string[]> = {
  go: ["go"],
  hono: ["js", "web", "hono"],
  spa: ["js", "web", "spa"],
  "ts-lib": ["js", "lib", "ts-lib"],
  "ts-monorepo": ["js", "lib", "ts-monorepo"],
};

/**
 * Files that only tell what an existing project is.
 */
export const detectionFiles = [
  "go.mod",
  "package.json",
  "pnpm-workspace.yaml",
  "react-router.config.ts",
];

const manifestSchema = v.looseObject({
  dependencies: v.optional(v.record(v.string(), v.string()), {}),
  devDependencies: v.optional(v.record(v.string(), v.string()), {}),
});

const monorepoSchema = v.object({ packages: v.pipe(v.array(v.string()), v.minLength(1)) });

/**
 * Returns undefined when unsure, so that the user has to pass `--kind`.
 */
export const detectKind = (
  files: Readonly<Record<string, string | undefined>>,
): Kind | undefined => {
  const manifest = files["package.json"];
  if (manifest === undefined) {
    return files["go.mod"] === undefined ? undefined : "go";
  }
  const { dependencies, devDependencies } = v.parse(manifestSchema, JSON.parse(manifest));
  if ("react-router" in dependencies) {
    if ("hono" in dependencies) {
      return "hono";
    }
    return /\bssr:\s*false\b/u.test(files["react-router.config.ts"] ?? "") ? "spa" : undefined;
  }
  if (v.is(monorepoSchema, parse(files["pnpm-workspace.yaml"] ?? ""))) {
    return "ts-monorepo";
  }
  return "vite-plus" in devDependencies ? "ts-lib" : undefined;
};
