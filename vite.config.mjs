import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

const root = path.dirname(fileURLToPath(import.meta.url))

function emitNodeEsm() {
  return {
    name: "emit-node-esm",
    writeBundle(options) {
      const outDir = options.dir || path.dirname(options.file)
      const esModule = path.join(outDir, "clampy.es5.js")
      const nodeModule = path.join(outDir, "clampy.mjs")
      const esMap = `${esModule}.map`
      const nodeMap = `${nodeModule}.map`

      if (!fs.existsSync(esModule)) {
        return
      }
      let code = fs.readFileSync(esModule, "utf8")
      code = code.replace("clampy.es5.js.map", "clampy.mjs.map")
      fs.writeFileSync(nodeModule, code)
      if (fs.existsSync(esMap)) {
        const map = JSON.parse(fs.readFileSync(esMap, "utf8"))
        map.file = "clampy.mjs"
        fs.writeFileSync(nodeMap, JSON.stringify(map))
      }
    },
  }
}

export default defineConfig({
  root,
  plugins: [emitNodeEsm()],
  build: {
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: path.resolve(root, ".vite/clampy.js"),
      name: "clampy",
      formats: ["es", "umd"],
      fileName: (format) => format === "umd" ? "clampy.umd.js" : "clampy.es5.js",
    },
  },
})
