import { isDeepStrictEqual } from "node:util";

import semver from "semver";
import { parseDocument, YAMLMap } from "yaml";

type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseObject = (contents: string, name: string): JsonObject => {
  const value: unknown = JSON.parse(contents);
  if (!isObject(value)) {
    throw new TypeError(`${name} is not a JSON object.`);
  }
  return value;
};

/**
 * Adds what is missing from `defaults`, and keeps every value the project already has.
 */
const fillMissing = (current: JsonObject, defaults: JsonObject): JsonObject => {
  const result = { ...current };
  for (const [key, value] of Object.entries(defaults)) {
    const existing = result[key];
    if (existing === undefined) {
      result[key] = value;
    } else if (isObject(existing) && isObject(value)) {
      result[key] = fillMissing(existing, value);
    }
  }
  return result;
};

/**
 * Reads the version from specs such as `^1.2.3`, `pnpm@1.2.3` and `npm:@scope/name@1.2.3`.
 */
const versionOf = (spec: string): semver.SemVer | null => {
  const range = spec.slice(spec.lastIndexOf("@") + 1);
  return semver.validRange(range) === null ? null : semver.minVersion(range);
};

/**
 * Never downgrades a project that is already ahead of the template, and never replaces a spec that
 * has no version, such as `file:` or `workspace:`.
 */
export const pickNewer = (current: string, template: string): string => {
  const currentVersion = versionOf(current);
  if (!currentVersion) {
    return current;
  }
  const templateVersion = versionOf(template);
  return templateVersion && semver.gte(currentVersion, templateVersion) ? current : template;
};

/**
 * Leaves the file's formatting alone when the merge changes nothing.
 */
const stringify = (merged: JsonObject, currentJson: JsonObject, current: string): string =>
  isDeepStrictEqual(merged, currentJson) ? current : `${JSON.stringify(merged, null, 2)}\n`;

const sortKeys = (value: JsonObject): JsonObject =>
  Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)));

/**
 * The only fields that the template fills in. A field such as `private` is the project's choice.
 */
const filledFields = new Set(["type", "scripts", "engines"]);

const mergeDependencies = (
  current: JsonObject,
  template: JsonObject,
  isTool: (name: string, spec: string) => boolean,
): JsonObject => {
  const merged = { ...current };
  for (const [name, spec] of Object.entries(template)) {
    const existing = merged[name];
    if (typeof spec === "string") {
      if (isTool(name, spec)) {
        merged[name] = spec;
      } else if (typeof existing === "string") {
        merged[name] = pickNewer(existing, spec);
      }
    }
  }
  return Object.keys(merged).length === Object.keys(current).length ? merged : sortKeys(merged);
};

const readSection = (json: JsonObject, name: string): JsonObject => {
  const value = json[name];
  return isObject(value) ? value : {};
};

/**
 * Tools that the template pins in its catalog are added when they are missing. Other packages are
 * only updated, because a project may have removed them on purpose.
 */
export const mergePackageJson = (current: string, template: string): string => {
  const currentJson = parseObject(current, "package.json");
  const templateJson = parseObject(template, "package.json");
  const defaults = Object.entries(templateJson).filter(([name]) => filledFields.has(name));
  const merged = fillMissing(currentJson, Object.fromEntries(defaults));

  const dependencies = readSection(currentJson, "dependencies");
  if ("dependencies" in currentJson) {
    const updates = readSection(templateJson, "dependencies");
    merged["dependencies"] = mergeDependencies(dependencies, updates, () => false);
  }
  merged["devDependencies"] = mergeDependencies(
    readSection(currentJson, "devDependencies"),
    readSection(templateJson, "devDependencies"),
    (name, spec) => spec.startsWith("catalog:") && !(name in dependencies),
  );

  const { packageManager } = templateJson;
  if (typeof packageManager === "string") {
    const existing = currentJson["packageManager"];
    merged["packageManager"] =
      typeof existing === "string" ? pickNewer(existing, packageManager) : packageManager;
  }
  return stringify(merged, currentJson, current);
};

export const mergeTsconfig = (current: string, template: string): string => {
  const currentJson = parseObject(current, "tsconfig.json");
  const merged = fillMissing(currentJson, parseObject(template, "tsconfig.json"));
  return stringify(merged, currentJson, current);
};

/**
 * Merges `pnpm-workspace.yaml` in place, so the project's comments and extra entries survive.
 */
export const mergeWorkspace = (current: string, template: string): string => {
  const document = parseDocument(current);
  const [error] = document.errors;
  if (error) {
    throw error;
  }
  const visit = (path: string[], value: unknown): void => {
    if (isObject(value)) {
      if (!document.hasIn(path)) {
        document.setIn(path, new YAMLMap());
      }
      for (const [key, child] of Object.entries(value)) {
        visit([...path, key], child);
      }
      return;
    }
    const existing: unknown = document.getIn(path);
    if (existing === undefined) {
      document.setIn(path, value);
    } else if (
      path[0] === "catalogs" &&
      typeof existing === "string" &&
      typeof value === "string"
    ) {
      document.setIn(path, pickNewer(existing, value));
    }
  };
  for (const [key, value] of Object.entries(parseDocument(template).toJS() as JsonObject)) {
    // A patch comes with a starter file that an existing project may not have.
    if (key !== "patchedDependencies") {
      visit([key], value);
    }
  }
  return document.toString({ lineWidth: 0 });
};

const vitePlusBlock = /<!--VITE PLUS START-->[\s\S]*<!--VITE PLUS END-->/u;

/**
 * Replaces only the Vite+ section, and appends it when the project has none.
 */
export const mergeAgents = (current: string, template: string): string => {
  const block = vitePlusBlock.exec(template)?.[0];
  if (block === undefined) {
    return current;
  }
  return vitePlusBlock.test(current)
    ? current.replace(vitePlusBlock, () => block)
    : `${current.trimEnd()}\n\n${block}\n`;
};

const vitePlusTool = /^(?<prefix>vite-plus\s*=\s*\{[^\n]*?version\s*=\s*)"[^"]*"/mu;

/**
 * Updates only the version of Vite+, because projects add their own tools and tasks.
 */
export const mergeMise = (current: string, template: string): string => {
  const version = /version\s*=\s*(?<version>"[^"]*")/u.exec(template)?.groups?.["version"];
  return version === undefined ? current : current.replace(vitePlusTool, `$<prefix>${version}`);
};
