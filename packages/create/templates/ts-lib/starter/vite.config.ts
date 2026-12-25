import { fmt, lint, pack, test } from "@sushichan044/vite-config/lib";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt,
  lint,
  pack: {
    ...pack,
    entry: [],
  },
  test,
});
