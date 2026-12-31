import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: path.resolve(root, "demo"),
  base: "./",
  server: {
    fs: {
      allow: [root],
    },
  },
  build: {
    outDir: path.resolve(root, "dist-demo"),
    emptyOutDir: true,
  },
})
