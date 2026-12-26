#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import * as prompts from "@clack/prompts";
import { prepareOptions, runTemplate, runTemplateCli } from "bingo";

import { kinds } from "../src/kinds.ts";
import { optionsSchema } from "../src/options.ts";
import template, { EXISTING_FILES, parseRepository } from "../src/template.ts";

// Add CLI entries here when adding options to src/options.ts.
const templateOptions = {
  kind: { type: "string" },
  name: { type: "string" },
  owner: { type: "string" },
  repository: { type: "string" },
} as const;

const runOptions = {
  mode: { type: "string" },
  offline: { type: "boolean" },
  "skip-requests": { type: "boolean" },
  "skip-files": { type: "boolean" },
  "skip-scripts": { type: "boolean" },
} as const;

const cliOptions = { ...templateOptions, ...runOptions, directory: { type: "string" } } as const;

function readExistingFiles(directory: string) {
  const files: Record<string, [string]> = {};
  for (const file of EXISTING_FILES) {
    const filePath = path.join(directory, file);
    if (fs.existsSync(filePath)) {
      files[file] = [fs.readFileSync(filePath, "utf8")];
    }
  }
  return files;
}

/**
 * Names from the `origin` remote, or from the path that ghq gives a repository, for projects whose
 * files do not mention their repository.
 */
function inferRepository(directory: string) {
  const { stdout } = spawnSync("git", ["remote", "get-url", "origin"], {
    cwd: directory,
    encoding: "utf8",
  });
  const [host, owner, repository] = path.resolve(directory).split(path.sep).slice(-3);
  return {
    ...(host === "github.com" ? { owner, repository } : {}),
    ...parseRepository(stdout),
  };
}

/**
 * Whether the directory is a repository without files, such as one from `ghq create`.
 */
function isEmptyRepository(directory: string) {
  if (!fs.existsSync(path.join(directory, ".git"))) {
    return false;
  }
  return fs.readdirSync(directory).every((name) => name === ".git" || name === ".DS_Store");
}

/**
 * The `--mode` argument, or undefined when it is not passed.
 */
function readMode(): "setup" | "transition" | undefined {
  const { values } = parseArgs({
    options: { mode: runOptions.mode },
    strict: false,
    allowPositionals: true,
  });
  if (values.mode === undefined || values.mode === "setup" || values.mode === "transition") {
    return values.mode;
  }
  throw new Error(`Invalid --mode "${String(values.mode)}". Use setup or transition.`);
}

function logSuggestions(suggestions: readonly string[] = []) {
  for (const suggestion of suggestions) {
    console.log(suggestion);
  }
}

function parseTemplateOptions(values: unknown) {
  const result = optionsSchema.safeParse(values);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => `--${issue.path.join(".")}`))];
    throw new Error(
      `Missing or invalid template options: ${names.join(", ")}. Pass them after -- in vp create.`,
    );
  }
  return result.data;
}

// Transition mode re-applies the template to an existing project, such as
// `vp create <generator> --transition`. It runs Bingo's programmatic API
// instead of its CLI, which can delete files, amend HEAD, and push.
async function transition() {
  const { values } = parseArgs({ options: cliOptions });
  const {
    directory = ".",
    offline,
    "skip-requests": skipRequests,
    "skip-files": skipFiles,
    "skip-scripts": skipScripts,
    ...provided
  } = values;
  if (!fs.existsSync(directory)) {
    throw new Error(
      `Directory does not exist: ${directory}. Transition mode updates an existing project.`,
    );
  }
  const files = readExistingFiles(directory);
  // Infers options that are not passed from the existing files through
  // `prepare()` in src/template.ts.
  const prepared = await prepareOptions(template, {
    directory,
    existing: {
      ...inferRepository(directory),
      ...optionsSchema.partial().parse(provided),
    },
    files,
    offline,
  });
  const { suggestions } = await runTemplate(template, {
    directory,
    files,
    mode: "transition",
    options: parseTemplateOptions(prepared),
    offline,
    skips: { requests: skipRequests, files: skipFiles, scripts: skipScripts },
  });
  logSuggestions(suggestions);
  return 0;
}

async function ask<T>(prompt: Promise<T | symbol>): Promise<T> {
  const answer = await prompt;
  if (prompts.isCancel(answer)) {
    throw new Error("Cancelled.");
  }
  return answer as T;
}

async function promptForMissing(values: { kind?: string; owner?: string }) {
  const kind =
    values.kind ??
    (await ask(
      prompts.select({
        message: "What to create (--kind)",
        options: kinds.map((value) => ({ value })),
      }),
    ));
  const owner =
    values.owner ??
    (await ask(
      prompts.text({
        message: "GitHub owner (--owner)",
        validate: (value) => ((value ?? "") === "" ? "Please enter a value." : undefined),
      }),
    ));
  return { ...values, kind, owner };
}

// Bingo's CLI refuses a directory that exists, so an empty repository is filled
// through its programmatic API. Nothing is committed.
async function setupEmptyRepository(directory: string, interactive: boolean) {
  const { values } = parseArgs({ options: cliOptions });
  const known = {
    repository: path.basename(path.resolve(directory)),
    ...inferRepository(directory),
    ...values,
  };
  const { suggestions } = await runTemplate(template, {
    directory,
    mode: "setup",
    offline: values.offline,
    options: parseTemplateOptions(interactive ? await promptForMissing(known) : known),
    skips: {
      requests: values["skip-requests"],
      files: values["skip-files"],
      scripts: values["skip-scripts"],
    },
  });
  console.log(`Wrote the template to ${path.resolve(directory)}. Review and commit it.`);
  logSuggestions(suggestions);
  return 0;
}

async function main() {
  const isHelp = process.argv.includes("--help") || process.argv.includes("--version");
  const mode = readMode();
  if (mode === "transition" && !isHelp) {
    return transition();
  }
  const isInteractive = process.env["VP_CREATE_INTERACTIVE"] !== "0";
  const { directory: requested } = parseArgs({
    options: cliOptions,
    strict: false,
    allowPositionals: true,
  }).values;
  const target = typeof requested === "string" ? requested : ".";
  if (!isHelp && isEmptyRepository(target)) {
    return setupEmptyRepository(target, isInteractive && process.stdin.isTTY);
  }
  if (isInteractive || isHelp) {
    // Bingo's CLI selects transition mode in a directory that contains `.git`
    // unless the mode is set.
    if (mode === undefined) {
      process.argv.push("--mode", "setup");
    }
    return runTemplateCli(template);
  }

  const { values } = parseArgs({ options: cliOptions });
  if (values.directory === undefined || values.directory.trim() === "") {
    throw new Error("Missing --directory. Pass generator options after -- in vp create.");
  }
  const options = parseTemplateOptions(values);
  if (fs.existsSync(values.directory)) {
    throw new Error(
      `Directory already exists: ${values.directory}. To update an existing project, run vp create with --transition.`,
    );
  }

  await runTemplate(template, {
    directory: values.directory,
    mode: "setup",
    options,
    offline: values.offline,
    skips: {
      requests: values["skip-requests"],
      files: values["skip-files"],
      scripts: values["skip-scripts"],
    },
  });
  return 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
