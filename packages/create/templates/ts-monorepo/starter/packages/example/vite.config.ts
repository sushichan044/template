import { pack } from "@sushichan044/vite-config/lib";
import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: [{ ...pack, entry: ["src/index.ts"] }],
});
