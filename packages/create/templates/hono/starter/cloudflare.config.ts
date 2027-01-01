import { bindings, defineConfig } from "cf/config";

import { PROD } from "./dev/constants.ts";
import * as entrypoint from "./server/app.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "__REPOSITORY__",
    compatibilityDate: "2026-11-29",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    entrypoint,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      DB: bindings.d1({
        name: "__REPOSITORY__-db",
        id: PROD.d1.databaseId,
      }),
    },
  },
});
