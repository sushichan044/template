import { z } from "zod";

/**
 * Bingo builds its CLI arguments and prompts from Zod schemas, so these cannot use Valibot.
 */
export const optionsSchema = z.object({
  existing: z
    .record(z.string(), z.string())
    .optional()
    .describe("Existing files that the template merges into"),
  kind: z
    .union([
      z.literal("ts-lib"),
      z.literal("ts-monorepo"),
      z.literal("spa"),
      z.literal("hono"),
      z.literal("go"),
    ])
    .describe("What to create"),
  name: z.string().optional().describe("npm package name, if it differs from the repository"),
  owner: z.string().describe("GitHub owner"),
  repository: z.string().describe("GitHub repository name"),
});
