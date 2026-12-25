/**
 * Drizzle-kit has responsibility to manage production migrations.
 *
 * Local migration is performed by `vp run db:migrate` command.
 */
import { defineConfig } from "drizzle-kit";

// NOTE: process.env values are only used in production migrations and set via Workers Builds.
export default defineConfig({
  dialect: "sqlite",
  driver: "d1-http",
  out: "./shared/db/migrations/",
  schema: "./shared/db/schema.ts",
});
