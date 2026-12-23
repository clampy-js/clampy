const fs = require("node:fs")

fs.rmSync("dist", { force: true, recursive: true })
fs.rmSync(".vite", { force: true, recursive: true })
