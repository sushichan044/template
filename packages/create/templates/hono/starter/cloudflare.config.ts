import { bindings, defineConfig } from "cf/config";

import { PROD } from "./dev/constants.ts";

export default defineConfig({
  worker: {
    name: "__REPOSITORY__",
    compatibilityDate: "2026-11-29",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    entrypoint: "./server/app.ts",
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
