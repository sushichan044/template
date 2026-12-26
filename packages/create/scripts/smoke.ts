/**
 * Generates one kind and runs the checks that its CI runs. Usage: `node scripts/smoke.ts <kind>
 * [directory]`
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type { Kind } from "../src/kinds.ts";
import { kinds } from "../src/kinds.ts";

const checks: Record<Kind, readonly string[]> = {
  go: ["go build ./...", "go vet ./...", "go test ./..."],
  hono: ["vp run generate", "vp check", "vp run knip", "vp test --project node", "vp run build"],
  spa: ["vp run generate", "vp check", "vp test", "vp run build"],
  "ts-lib": ["vp pack", "vp check", "vp test"],
  "ts-monorepo": ["vp run build", "vp check", "vp test"],
};

const run = (command: string, cwd: string, env: NodeJS.ProcessEnv = process.env): void => {
  console.log(`\n$ ${command}`);
  const { status } = spawnSync(command, { cwd, env, shell: true, stdio: "inherit" });
  if (status !== 0) {
    throw new Error(`\`${command}\` failed.`);
  }
};

const kind = kinds.find((candidate) => candidate === process.argv[2]);
if (kind === undefined) {
  throw new Error(`Pass one of: ${kinds.join(", ")}`);
}

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "smoke-"));
const project = process.argv[3] ?? path.join(temporary, "github.com/me/my-repo");

const generator = path.join(import.meta.dirname, "../dist/index.mjs");
// The same state as after `ghq create me/my-repo`.
fs.mkdirSync(project, { recursive: true });
run("git init --quiet", project);
run(`node "${generator}" --kind ${kind} --owner me --offline --skip-requests`, project, {
  ...process.env,
  VP_CREATE_INTERACTIVE: "0",
});
if (fs.readlinkSync(path.join(project, "CLAUDE.md")) !== "AGENTS.md") {
  throw new Error("`CLAUDE.md` does not link to `AGENTS.md`.");
}

if (kind !== "go") {
  run("pnpm install --no-frozen-lockfile", project);
}

const bin = path.join(project, "node_modules/.bin");
const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}` };
for (const command of checks[kind]) {
  run(command, project, env);
}
