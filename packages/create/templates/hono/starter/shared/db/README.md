# Database and authentication schema

The application uses Cloudflare D1 with Drizzle ORM 1.0 RC and Relations v2. Better Auth stores users,
accounts, sessions, verification records, and rate limits in D1. D1 supports the
atomic operations required for single-use verification records; Workers KV does not.

- `auth-schema.ts` is generated from `shared/auth/server.ts` and `dev/auth.ts`.
- `schema.ts` exports the tables and relations passed to Drizzle and Better Auth.
- `client.ts` creates D1 clients for Workers and libSQL clients for Node.js tooling,
  passing the generated `authRelations` to the Relations v2 query API.
- `migrations/` uses the Drizzle v3 directory format. Each timestamped directory
  contains `migration.sql` and `snapshot.json`. Keep applied SQL unchanged.
