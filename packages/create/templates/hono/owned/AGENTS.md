# AGENTS.md

Check all quality checks passing before stop.

```bash
vp run generate && vp check --fix
```

<!--VITE PLUS START-->

<!--VITE PLUS START-->

## Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at <https://viteplus.dev/guide/>.

### Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

<!--VITE PLUS END-->

## Overview

- `app/`: React Router Frontend
  - Using React Compiler, usually no need to write `useMemo`, `uesCallback`, `memo`.
  - See `app/app.css` for TailwindCSS setup.
  - Using `base-ui` as a headless component library.
  - Use tailwindcss skill for TailwindCSS v4 advanced features.
- `shared/`: Better Auth, Drizzle ORM
  - Use proper skills for them.
- `server/`: Hono Server

## Preferences

### Vitest

- Use `assert` for premise, `expect` for purpose.
- Use `test.extend` for lifecycle.
  - `onCleanup` is useful.
- Use table tests if suitable.
- Use `fs-fixture` for tests needs file setup.
- Use `.node.test.{ts,tsx}` for node runtime tests like testing logic, and use `.browser.test.{ts,tsx}` for browser runtime tests like testing React components.
