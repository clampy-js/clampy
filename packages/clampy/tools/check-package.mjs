import { existsSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import vm from "node:vm"

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const packageJson = JSON.parse(await readFile(join(projectRoot, "package.json"), "utf8"))

function npmInvocation() {
  const npmCli = join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js")
  if (existsSync(npmCli)) return { command: process.execPath, prefix: [npmCli] }
  if (process.platform === "win32") {
    throw new Error("npm CLI was not found next to Node.js")
  }
  return { command: "npm", prefix: [] }
}

async function assertFile(packageDir, relativePath, label) {
  if (typeof relativePath !== "string" || !relativePath) {
    throw new Error(`${label} metadata is missing`)
  }
  try {
    await stat(join(packageDir, relativePath))
  } catch {
    throw new Error(`${label} path does not exist: ${relativePath}`)
  }
}

async function checkPackageMetadata(fixture, packageName) {
  const packageDir = join(fixture, "node_modules", ...packageName.split("/"))
  const metadata = JSON.parse(await readFile(join(packageDir, "package.json"), "utf8"))

  if (metadata.main !== "dist/clampy.umd.js" || metadata.module !== "dist/clampy.es5.js") {
    throw new Error("package must preserve the legacy UMD and ESM entry points")
  }
  await assertFile(packageDir, metadata.main, "main")
  await assertFile(packageDir, metadata.module, "module")
  await assertFile(packageDir, "dist/clampy.d.ts", "legacy declaration")

  const declarationEntry = metadata.types ?? metadata.typings
  const declarationPaths = Array.isArray(declarationEntry) ? declarationEntry : [declarationEntry]
  if (!declarationPaths.length || declarationPaths.some((path) => typeof path !== "string")) {
    throw new Error("types/typings metadata is missing")
  }
  for (const declarationPath of declarationPaths) {
    await assertFile(packageDir, declarationPath, "types/typings")
  }

  const umdPath = join(packageDir, metadata.main)
  const umdSource = await readFile(umdPath, "utf8")
  const legacyGlobal = { Symbol: undefined }
  vm.runInNewContext(umdSource, legacyGlobal, { filename: umdPath })
  if (typeof legacyGlobal.clampy?.clamp !== "function") {
    throw new Error("legacy UMD bundle does not expose the clampy global API")
  }

  try {
    await stat(join(packageDir, "dist", "docs"))
    throw new Error("packed package must not ship dist/docs")
  } catch (error) {
    if (error?.code !== "ENOENT") throw error
  }
}

async function checkConsumers(fixture, packageName) {
  const importLine = `import { clamp, ClampOptions, ClampResponse } from ${JSON.stringify(packageName)}\n`
  const consumerBody =
    `${importLine}\n` +
    `declare const element: HTMLElement\n` +
    `const options = new ClampOptions()\n` +
    `const response: ClampResponse = clamp(element, options)\n` +
    `void response\n`
  await writeFile(join(fixture, "consumer.mts"), consumerBody, "utf8")
  await writeFile(join(fixture, "consumer.cts"), consumerBody, "utf8")

  const tsc = join(projectRoot, "node_modules", "typescript", "bin", "tsc")
  await stat(tsc)
  await writeFile(
    join(fixture, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          module: "NodeNext",
          moduleResolution: "NodeNext",
          target: "ES2022",
          lib: ["ES2022", "DOM"],
          strict: true,
          noEmit: true,
        },
        files: ["consumer.mts", "consumer.cts"],
      },
      null,
      2
    ),
    "utf8"
  )
  execFileSync(process.execPath, [tsc, "--project", join(fixture, "tsconfig.json")], {
    cwd: fixture,
    stdio: "inherit",
  })

  const esmConsumer = join(fixture, "runtime.mjs")
  await writeFile(
    esmConsumer,
    `${importLine}if (typeof clamp !== "function" || typeof ClampOptions !== "function" || typeof ClampResponse !== "function") throw new Error("named ESM exports are missing")\n`,
    "utf8"
  )
  execFileSync(process.execPath, [esmConsumer], { cwd: fixture, stdio: "inherit" })

  const cjsConsumer = join(fixture, "runtime.cjs")
  await writeFile(
    cjsConsumer,
    `const name = ${JSON.stringify(packageName)}
for (const path of [name, name + "/dist/clampy.umd", name + "/dist/lib/clampy"]) {
  const api = require(path)
  if (typeof api.clamp !== "function" || typeof api.ClampOptions !== "function" || typeof api.ClampResponse !== "function") {
    throw new Error("named CommonJS exports are missing from " + path)
  }
}
`,
    "utf8"
  )
  execFileSync(process.execPath, [cjsConsumer], { cwd: fixture, stdio: "inherit" })
}

const archive = process.argv[2]
if (!archive || process.argv.length !== 3) {
  console.error("usage: node tools/check-package.mjs <tarball>")
  process.exitCode = 1
} else {
  const archivePath = resolve(process.cwd(), archive)
  const archiveStat = await stat(archivePath)
  if (!archiveStat.isFile()) throw new Error(`tarball is not a file: ${archivePath}`)

  const fixture = await mkdtemp(join(tmpdir(), "clampy-package-check-"))
  try {
    await writeFile(join(fixture, "package.json"), JSON.stringify({ private: true, type: "module" }), "utf8")
    const npm = npmInvocation()
    execFileSync(
      npm.command,
      [...npm.prefix, "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock", "--no-save", archivePath],
      { cwd: fixture, env: { ...process.env, npm_config_ignore_scripts: "true" }, stdio: "inherit" }
    )
    await checkPackageMetadata(fixture, packageJson.name)
    await checkConsumers(fixture, packageJson.name)
    console.log(`Package checks passed for ${packageJson.name}`)
  } finally {
    await rm(fixture, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 })
  }
}
