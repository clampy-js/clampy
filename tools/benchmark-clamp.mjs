import { readFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import ts from "typescript"

const { outputText } = ts.transpileModule(readFileSync("src/clampy.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
})

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const results = await page.evaluate(async (code) => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
    const { clamp } = await import(url)
    URL.revokeObjectURL(url)

    if (!CSS.supports("-webkit-line-clamp", "2")) {
      throw new Error("This browser does not support the native CSS clamp fixture")
    }
    const style = document.createElement("style")
    style.textContent = ".native-clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }"
    document.head.append(style)

    function measure(text, mode, nested) {
      const times = []
      let reads = 0
      let output
      for (let run = 0; run < 7; run++) {
        let layoutReads = 0
        const fixture = document.createElement("p")
        fixture.style.cssText = "width:180px;margin:0;font:16px/20px Arial,sans-serif"
        const content = nested ? fixture.appendChild(document.createElement("em")) : fixture
        content.textContent = text
        for (const key of ["clientHeight", "scrollHeight"]) {
          const { get } = Object.getOwnPropertyDescriptor(Element.prototype, key)
          Object.defineProperty(fixture, key, { get() { layoutReads++; return get.call(this) } })
        }
        document.body.append(fixture)
        if (fixture.clientHeight <= 40) throw new Error("Fixture must overflow two lines")
        const original = fixture.innerHTML
        layoutReads = 0

        const start = performance.now()
        let response
        if (mode === "css") fixture.classList.add("native-clamp")
        else response = clamp(fixture, { clamp: "2", search: mode })
        // Force pending layout inside the timing window for all modes.
        const height = fixture.clientHeight
        const elapsed = performance.now() - start
        reads = layoutReads

        if (height !== 40) throw new Error(`${mode} did not render two lines`)
        if (mode === "css") {
          if (fixture.innerHTML !== original) throw new Error("CSS unexpectedly changed the HTML")
        } else {
          if (fixture.scrollHeight > 40 || response.clamped !== fixture.innerHTML || !fixture.textContent.endsWith("…")) {
            throw new Error(`Invalid clamp in ${mode} mode`)
          }
          output = response.clamped
        }
        if (run >= 2) times.push(elapsed)
        fixture.remove()
      }
      times.sort((a, b) => a - b)
      return { output, reads, ms: times[2] }
    }

    const fixtures = [
      { words: 20 },
      { words: 200 },
      { words: 2000 },
      { words: 200, nested: true },
    ]

    return fixtures.map(({ words, nested }) => {
      const label = `${words} words${nested ? " in nested markup" : ""}`
      const text = "Alpha bravo charlie delta echo ".repeat(words / 5).trimEnd()
      const linear = measure(text, "linear", nested)
      const binary = measure(text, "binary", nested)
      if (linear.output !== binary.output) throw new Error(`Output changed for ${label}`)
      const css = measure(text, "css", nested)
      return { label, linear, binary, css }
    })
  }, outputText)

  console.log(`Chromium ${browser.version()}: median of 5 samples after 2 warmups`)
  console.log("Already-mounted fixtures; timings include the final layout read.")
  console.table(results.map(({ label, linear, binary, css }) => {
    const format = ({ ms, reads }) => `${ms.toFixed(2)} ms (${reads} ${reads === 1 ? "read" : "reads"})`
    return { fixture: label, linear: format(linear), binary: format(binary), CSS: format(css) }
  }))
} finally {
  await browser.close()
}
