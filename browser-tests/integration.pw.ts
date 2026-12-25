import { expect, test } from "@playwright/test"

test("responsive Unicode excerpts match measurement and direct clamping", async ({ page }) => {
  await page.goto("/demo/")
  const results = await page.evaluate(async () => {
    const { clamp, measureClamp, observeClamp } = await import("/src/clampy.ts")
    const source = document.createElement("p")
    source.style.cssText = "width:120px;font:16px/24px Arial;overflow-wrap:anywhere"
    source.textContent = "東京👩🏽‍💻 café مرحبا ".repeat(8)
    const live = source.cloneNode(true) as HTMLElement
    const direct = source.cloneNode(true) as HTMLElement
    document.body.append(source, live, direct)
    const options = { clamp: "2", boundary: "grapheme" } as const
    const controller = observeClamp(live, options)
    const compare = () => {
      direct.textContent = source.textContent
      const expected = clamp(direct, { ...options, reportDidClamp: true })
      return { expected, measured: measureClamp(source, options), live: live.innerHTML }
    }
    const narrow = compare()
    for (const el of [source, live, direct]) el.style.width = "320px"
    await new Promise<void>(resolve => {
      const observer = new MutationObserver(() => {
        observer.disconnect()
        resolve()
      })
      observer.observe(live, { childList: true })
    })
    const wide = compare()
    controller.disconnect()
    return [narrow, wide]
  })
  for (const { expected, measured, live } of results) {
    expect(measured).toEqual(expected)
    expect(live).toBe(expected.clamped)
  }
  expect(results[1].live.length).toBeGreaterThan(results[0].live.length)
})
