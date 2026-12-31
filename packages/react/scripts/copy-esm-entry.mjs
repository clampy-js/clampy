import { copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const legacyEntry = join(dist, "index.es.js");
const esmEntry = join(dist, "index.es.mjs");

if (!existsSync(legacyEntry)) {
  throw new Error(`Vite did not emit the legacy ESM entry at ${legacyEntry}`);
}

copyFileSync(legacyEntry, esmEntry);
