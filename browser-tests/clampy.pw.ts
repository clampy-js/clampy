import { test, expect } from "@playwright/test"

test("clamps overflowing content in a real browser layout", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.textContent =
      "Alpha bravo charlie delta echo foxtrot golf hotel india juliett kilo lima mike november oscar papa quebec romeo."
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;top:0;width:180px;height:40px;overflow:hidden;margin:0;font:16px/20px Arial,sans-serif;"
    document.body.append(fixture)

    const original = fixture.innerHTML
    const originalScrollHeight = fixture.scrollHeight
    const response = clamp(fixture, { clamp: "40px" })

    return {
      original,
      originalScrollHeight,
      clamped: response.clamped,
      finalScrollHeight: fixture.scrollHeight,
      clientHeight: fixture.clientHeight,
    }
  })

  expect(result.originalScrollHeight).toBeGreaterThan(result.clientHeight + 4)
  expect(result.clamped).not.toBe(result.original)
  expect(result.clamped).toMatch(/…$/)
  expect(result.finalScrollHeight).toBeLessThanOrEqual(result.clientHeight + 4)
})
