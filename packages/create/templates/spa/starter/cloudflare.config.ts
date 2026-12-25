import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "__REPOSITORY__",
    compatibilityDate: "2026-11-29",
    assets: { notFoundHandling: "single-page-application" },
  },
});
