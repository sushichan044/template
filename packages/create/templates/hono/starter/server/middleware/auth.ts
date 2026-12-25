import { honoFactory } from "../hono";

export const requireAuth = honoFactory.defineMiddleware(async (c, next) => {
  const auth = c.get("auth");

  if (!auth.context) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  await next();
});
