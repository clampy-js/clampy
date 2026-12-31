import { readFileSync, appendFileSync } from "node:fs"

const tag = process.argv[2]
const match = /^(?:(clampy|react|vue|angular|website)-)?v(.+)$/.exec(tag)
if (!match) throw new Error("Expected <project>-v<version> or v<core-version>")
const [, project = "clampy", version] = match
const directory = project === "website" ? "apps/website" : "packages/" + project
const manifest = JSON.parse(readFileSync(directory + "/package.json", "utf8"))
if (project === "angular") {
  const library = JSON.parse(readFileSync(directory + "/projects/clampy-js/ngx-clampy/package.json", "utf8"))
  if (library.version !== version || library.name !== manifest.name) {
    throw new Error("Angular library and workspace manifests must match the release")
  }
}
if (version !== manifest.version) {
  throw new Error(tag + " does not match " + directory + " version " + manifest.version)
}
console.log("Validated", manifest.name, version)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "project=" + project + "\n")
