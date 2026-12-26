# @sushichan044/create

## Usage

```bash
# New project
vp create @sushichan044
pnpm dlx @sushichan044/create --kind go

# New project in an empty repository
cd "$(ghq create owner/name)"
vp create @sushichan044

# Existing project, from its root
pnpm dlx @sushichan044/create --mode transition
```

Use `pnpm dlx` for Go, because `vp create` migrates the projects it creates to Vite+.

In a repository without files, the project is written to the current directory and nothing is committed. The owner and the name are read from the path that ghq uses, or from the `origin` remote.

Commit your work before you update an existing project, and review the diff afterwards. The kind and the repository name are read from the project. Pass `--kind`, `--owner` or `--repository` when they cannot be inferred.

## Templates

Each kind is made of layers, listed in `src/kinds.ts`. A later layer replaces files of an earlier one.

- `owned/`: written every time.
- `starter/`: written only to a new project.

These `owned/` files are merged into the project's own version. Every other one is overwritten.

| File                  | What the template changes                                                      |
| --------------------- | ------------------------------------------------------------------------------ |
| `package.json`        | Missing scripts and catalog tools, and older versions of packages already used |
| `pnpm-workspace.yaml` | Missing settings and older versions                                            |
| `tsconfig.json`       | Missing options                                                                |
| `mise.toml`           | The version of Vite+                                                           |
| `AGENTS.md`           | The Vite+ section                                                              |

Versions are never downgraded.

`CLAUDE.md` becomes a link to `AGENTS.md`. When both exist with different contents, it is kept and you are told.

`vite.config.ts` cannot be merged, so shared settings reach existing projects through `@sushichan044/vite-config`.
