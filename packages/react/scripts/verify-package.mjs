import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const temp = mkdtempSync(join(tmpdir(), "react-clampy-package-"));

const quoteWindows = (value) => `"${String(value).replaceAll('"', '\\"')}"`;
const runPnpm = (args, cwd) => {
  if (process.platform === "win32") {
    const shellArg = (value) => /[\s&()]/.test(String(value)) ? quoteWindows(value) : value;
    const command = ["pnpm", ...args.map(shellArg)].join(" ");
    return execFileSync(process.env.ComSpec, ["/d", "/s", "/c", command], {
      cwd,
      stdio: "inherit"
    });
  }
  return execFileSync("pnpm", args, { cwd, stdio: "inherit" });
};

try {
  const archive = process.argv[2];
  if (archive) {
    copyFileSync(archive, join(temp, basename(archive)));
  } else {
    // Build separately so the archive check can also run on Node 18.
    runPnpm(["pack", `--pack-destination=${temp}`, "--config.ignore-scripts=true"], root);
  }
  const archiveName = readdirSync(temp).find((entry) => entry.endsWith(".tgz"));
  if (!archiveName) throw new Error(`No packed archive was created in ${temp}`);

  // Keep tar's cwd local and pass only a basename. GNU tar on Git Bash treats
  // an absolute C:\ path as a remote-host operand otherwise.
  const listing = execFileSync("tar", ["-tzf", archiveName], {
    cwd: temp,
    encoding: "utf8"
  })
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  const required = [
    "package/package.json",
    "package/dist/index.js",
    "package/dist/index.es.js",
    "package/dist/index.es.mjs"
  ];
  for (const entry of required) {
    if (!listing.includes(entry)) throw new Error(`Archive is missing ${entry}`);
  }
  if (listing.some((entry) => entry.startsWith("package/src/"))) {
    throw new Error("Archive unexpectedly contains source files");
  }

  // Install the archive in a clean fixture with the package's declared React
  // 16 peer range. This avoids accidentally proving imports with repo-local
  // React 19 development dependencies.
  const consumer = join(temp, "consumer");
  const consumerPackage = {
    name: "react-clampy-packed-fixture",
    private: true,
    type: "module",
    dependencies: {
      "@clampy-js/react-clampy": `file:../${basename(archiveName)}`,
      "prop-types": "15.8.1",
      react: "16.14.0",
      "react-dom": "16.14.0"
    }
  };
  mkdirSync(consumer, { recursive: true });
  writeFileSync(join(consumer, "package.json"), JSON.stringify(consumerPackage, null, 2));
  runPnpm(["install", "--dir", consumer, "--no-lockfile", "--ignore-scripts"], temp);

  const entry = join(consumer, "check.mjs");
  writeFileSync(
    entry,
    `import { createRequire } from "node:module";
import Clampy from "@clampy-js/react-clampy";
if (typeof Clampy !== "function") throw new Error("ESM default export is not a component");
const require = createRequire(import.meta.url);
const cjs = require("@clampy-js/react-clampy");
if (typeof cjs !== "function") throw new Error("CJS default export is not a component");
const reactVersion = require("react/package.json").version;
if (!reactVersion.startsWith("16.")) throw new Error("Expected React 16, got " + reactVersion);
for (const deepImport of [
  "@clampy-js/react-clampy/dist/index.js",
  "@clampy-js/react-clampy/dist/index.es.js",
  "@clampy-js/react-clampy/dist/index.es.mjs"
]) require.resolve(deepImport);
`
  );
  execFileSync(process.execPath, [entry], { cwd: consumer, stdio: "inherit" });
  console.log(`Verified ${required.join(", ")}, React 16 fixture imports, and legacy deep imports.`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
