import { defineConfig } from "vite-plus";

import { pack } from "../vite-config/src/lib.ts";

export default defineConfig({
  pack: [{ ...pack, dts: false, entry: { index: "bin/index.ts" } }],
});
