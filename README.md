# template

Starts new repositories, and updates existing ones, from one set of [Bingo](https://create.bingo) templates.

| Kind          | Contents                                                     |
| ------------- | ------------------------------------------------------------ |
| `ts-lib`      | TypeScript library                                           |
| `ts-monorepo` | TypeScript libraries in a pnpm workspace                     |
| `spa`         | React Router SPA on Cloudflare, without server code          |
| `hono`        | React Router and Hono on Cloudflare, with Better Auth and D1 |
| `go`          | Go module                                                    |

## Packages

- [`@sushichan044/create`](./packages/create): the templates.
- [`@sushichan044/vite-config`](./packages/vite-config): the Vite+ settings that the generated projects import.

## Development

```bash
vp install
vp run -r build
vp check
vp test

# Generate one kind and run the checks of its CI
node packages/create/scripts/smoke.ts spa
```
