import fs from "node:fs"
import typescript from "@rollup/plugin-typescript"

const pkg = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")
)

export default {
  input: "src/clampy.ts",
  output: [
    { file: pkg.main, name: "clampy", format: "umd", sourcemap: true },
    { file: pkg.module, format: "es", sourcemap: true },
  ],
  plugins: [
    typescript({ tsconfig: "./tsconfig.rollup.json" }),
  ],
}
