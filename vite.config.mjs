import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import remapping from "@jridgewell/remapping"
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

      for (const outputName of ["clampy.es5.js", "clampy.umd.js"]) {
        const outputMap = path.join(outDir, `${outputName}.map`)
        if (!fs.existsSync(outputMap)) {
          continue
        }
        const map = JSON.parse(fs.readFileSync(outputMap, "utf8"))
        const inputMap = JSON.parse(fs.readFileSync(path.join(root, ".vite/clampy.js.map"), "utf8"))
        const remapped = remapping(map, (source) => {
          const normalized = source.replaceAll("\\", "/")
          return normalized.endsWith("/.vite/clampy.js") ? inputMap : null
        })
        remapped.file = outputName
        fs.writeFileSync(outputMap, JSON.stringify(remapped))
      }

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
      const types = path.join(root, "dist/types/clampy.d.ts")
      if (fs.existsSync(types)) {
        fs.copyFileSync(types, path.join(outDir, "clampy.d.ts"))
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
    rolldownOptions: {
      output: {
        generatedCode: {
          symbols: false,
        },
      },
    },
    lib: {
      entry: path.resolve(root, ".vite/clampy.js"),
      name: "clampy",
      formats: ["es", "umd"],
      fileName: (format) => format === "umd" ? "clampy.umd.js" : "clampy.es5.js",
    },
  },
})
