# __REPOSITORY__

Cloudflare Workers app with Hono, React Router, Tailwind CSS, Better Auth and D1.

## Development

```bash
vp install
vp run dev
```

`vp install` also generates the Cloudflare types, the auth schema and the first migration. Commit them.

## Before deploying

1. Create a D1 database and set its ID in `dev/constants.ts`.
2. Set `prodOrigin` in `shared/url.ts`.
