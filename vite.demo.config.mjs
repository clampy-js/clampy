import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root,
  base: "/demo/",
  build: {
    outDir: path.resolve(root, "dist-demo"),
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(root, "demo/index.html"),
    },
  },
})
