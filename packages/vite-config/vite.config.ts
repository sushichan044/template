import { defineConfig } from "vite-plus";

import { pack } from "./src/lib.ts";

export default defineConfig({
  pack: [{ ...pack, entry: ["src/lib.ts", "src/web.ts"] }],
});
