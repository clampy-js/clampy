import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(root, "example"),
  plugins: [react()],
  resolve: {
    alias: {
      "@clampy-js/react-clampy": resolve(root, "src/index.js")
    }
  },
  server: {
    port: 4188
  },
  build: {
    outDir: resolve(root, "example/dist"),
    emptyOutDir: true
  }
});
