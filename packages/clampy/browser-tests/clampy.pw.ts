import { test, expect } from "@playwright/test"

test("clamps overflowing content in a real browser layout", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.textContent =
      "Alpha bravo charlie delta echo foxtrot golf hotel india juliett kilo lima mike november oscar papa quebec romeo."
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;top:0;width:180px;margin:0;font:16px/20px Arial,sans-serif;"
    document.body.append(fixture)

    const original = fixture.innerHTML
    const originalScrollHeight = fixture.scrollHeight
    const response = clamp(fixture, { clamp: "2", reportDidClamp: true })

    return {
      original,
      originalScrollHeight,
      didClamp: response.didClamp,
      clamped: response.clamped,
      finalScrollHeight: fixture.scrollHeight,
      finalHtml: fixture.innerHTML,
    }
  })

  expect(result.originalScrollHeight).toBeGreaterThan(40)
  expect(result.didClamp).toBe(true)
  expect(result.clamped).not.toBe(result.original)
  expect(result.clamped).toBe(result.finalHtml)
  expect(result.clamped).toMatch(/…$/)
  expect(result.finalScrollHeight).toBeLessThanOrEqual(40)
})

test("does not report truncation when the text fits", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText = "width:180px;margin:0;font:16px/20px Arial"
    fixture.textContent = "Short text."
    document.body.append(fixture)
    const { didClamp } = clamp(fixture, { clamp: "2", reportDidClamp: true })
    const text = fixture.textContent
    fixture.remove()
    return { didClamp, text }
  })

  expect(result).toEqual({ didClamp: false, text: "Short text." })
})

test("demo expands and collapses the excerpt with the keyboard", async ({ page }) => {
  await page.goto("/demo/")

  const excerpt = page.locator("#expandable-excerpt")
  const toggle = page.getByRole("button", { name: "Read more" })
  await expect(toggle).toHaveAttribute("aria-expanded", "false")
  await expect(excerpt).toHaveText(/…$/)
  const preview = await excerpt.textContent()

  await toggle.focus()
  await page.keyboard.press("Enter")
  const collapse = page.getByRole("button", { name: "Read less" })
  await expect(collapse).toHaveAttribute("aria-expanded", "true")
  await expect(collapse).toBeFocused()
  await expect(excerpt).toHaveText(/the entire passage again\.$/)

  await page.keyboard.press("Space")
  await expect(toggle).toHaveAttribute("aria-expanded", "false")
  await expect(excerpt).toHaveText(preview ?? "")
})

const prose = "Alpha bravo charlie delta echo. ".repeat(80).trimEnd()
const searchFixtures = [
  { name: "punctuated text", original: prose, reads: "fewer" },
  { name: "unbroken text", original: "alphabet".repeat(80), reads: "fewer" },
  { name: "nested markup", original: `<em>${prose}</em>`, reads: "same" },
  { name: "fixed-height content", original: prose, fixedHeight: true },
]

for (const { name, original, reads, fixedHeight } of searchFixtures) {
  test(`binary search keeps the same cutoff for ${name}`, async ({ page }) => {
    await page.goto("/demo/")

    const result = await page.evaluate(async ({ original, fixedHeight }) => {
      const { clamp } = await import("/src/clampy.ts")

      function run(search: "linear" | "binary") {
        const fixture = document.createElement("p")
        fixture.style.cssText =
          "position:absolute;left:-10000px;width:180px;margin:0;font:16px/20px Arial;overflow-wrap:anywhere"
        if (fixedHeight) fixture.style.height = "40px"
        fixture.innerHTML = original
        let reads = 0
        for (const key of ["clientHeight", "scrollHeight"]) {
          const get = Object.getOwnPropertyDescriptor(Element.prototype, key)?.get
          if (!get) throw new Error(`Missing ${key} getter`)
          Object.defineProperty(fixture, key, { get() { reads++; return get.call(this) } })
        }
        document.body.append(fixture)
        const response = clamp(fixture, { clamp: "2", search })
        const clampReads = reads
        const result = {
          response,
          html: fixture.innerHTML,
          text: fixture.textContent,
          height: fixture.scrollHeight,
          reads: clampReads,
        }
        fixture.remove()
        return result
      }

      return { linear: run("linear"), binary: run("binary") }
    }, { original, fixedHeight })

    expect(Object.keys(result.linear.response).sort()).toEqual(["clamped", "original"])
    expect(Object.keys(result.binary.response).sort()).toEqual(["clamped", "original"])
    expect(result.binary.response.original).toBe(original)
    expect(result.binary.response.clamped).toBe(result.linear.response.clamped)
    expect(result.binary.html).toBe(result.binary.response.clamped)
    expect(result.binary.text).toMatch(/…$/)
    expect(result.binary.height).toBe(result.linear.height)
    if (!fixedHeight) expect(result.binary.height).toBeLessThanOrEqual(40)
    if (reads === "fewer") expect(result.binary.reads).toBeLessThan(result.linear.reads / 4)
    if (reads === "same") expect(result.binary.reads).toBe(result.linear.reads)
  })
}
