import { fmt, lint, test } from "@sushichan044/vite-config/lib";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt,
  lint: {
    ...lint,
    categories: { ...lint.categories, pedantic: "error" },
  },
  test: {
    ...test,
    projects: [
      {
        test: {
          name: "example",
          include: ["packages/example/**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
        },
      },
    ],
  },
});
