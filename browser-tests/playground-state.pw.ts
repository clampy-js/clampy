import { expect, test } from "@playwright/test"

test.describe("playground state contract", () => {
  test("round-trips Unicode states and falls back for malformed hashes", async ({ page }) => {
    await page.goto("/demo/")

    const result = await page.evaluate(async () => {
      const module = await import("/demo/state.js")
      const source = "日本語と العربية و 👩🏽‍💻 café — <strong>nested</strong>"
      const state = {
        ...module.presets[4].state,
        source,
        html: true,
        boundary: "sentence",
        locale: "ja",
        width: 444,
        height: 222,
      }
      const hash = module.encodeState(state)
      return {
        hashStartsWithMarker: hash.startsWith("#"),
        roundTrip: module.readState(hash),
        malformed: module.readState("#%E0%A4%A"),
        hostileUrl: module.readState("https://example.test/#%7Bnot-json"),
        first: module.presets[0].state,
      }
    })

    expect(result.hashStartsWithMarker).toBe(true)
    expect(result.roundTrip.source).toContain("日本語")
    expect(result.roundTrip.source).toContain("العربية")
    expect(result.roundTrip.source).toContain("👩🏽‍💻")
    expect(result.roundTrip.boundary).toBe("sentence")
    expect(result.roundTrip.locale).toBe("ja")
    expect(result.roundTrip.width).toBe(444)
    expect(result.malformed).toEqual(result.first)
    expect(result.hostileUrl).toEqual(result.first)
  })

  test("sanitizes inline markup, dangerous suffixes, and generated examples", async ({ page }) => {
    await page.goto("/demo/")

    const result = await page.evaluate(async () => {
      const module = await import("/demo/state.js")
      const sanitized = module.sanitizeHTML(
        '<strong class="unsafe">safe</strong><a href="https://example.test">link</a>' +
        '<img src="https://example.test/x" onerror="alert(1)"><script>alert(2)</script>' +
        '<em><mark>nested</mark></em>',
      )
      const hostile = {
        ...module.presets[0].state,
        html: true,
        source: '<script>window.__xss = true</script><strong onclick="alert(1)">safe</strong>',
        truncationHTML: '<a href="javascript:alert(1)">suffix</a><img src="//bad.test">',
        boundary: "legacy",
      }
      return {
        sanitized,
        code: module.codeFor(hostile),
      }
    })

    expect(result.sanitized).toContain("<strong>safe</strong>")
    expect(result.sanitized).toContain("<em><mark>nested</mark></em>")
    expect(result.sanitized).not.toContain("class=")
    expect(result.sanitized).not.toContain("href=")
    expect(result.sanitized).not.toContain("<img")
    expect(result.sanitized).not.toContain("<script")
    expect(result.code).toContain('import { clamp }')
    expect(result.code).not.toContain('boundary: "legacy"')
    expect(result.code).not.toContain("href=")
    expect(result.code).not.toContain("<img")
    expect(result.code).not.toContain("<script")
    expect(result.code).toContain("reportDidClamp: true")
  })

  test("bounds hostile fields and emits the correct API for each mode", async ({ page }) => {
    await page.goto("/demo/")

    const result = await page.evaluate(async () => {
      const module = await import("/demo/state.js")
      const base = module.presets[0].state
      const hostile = module.readState(module.encodeState({
        ...base,
        source: "x".repeat(100000),
        clamp: "1; height: 999999px",
        width: -1,
        height: Number.POSITIVE_INFINITY,
        splitOnChars: ["x".repeat(1000)],
        locale: "not a locale",
      }))
      return {
        hostile,
        observeCode: module.codeFor({
          ...base,
          mode: "observe",
          boundary: "word",
          locale: "ar",
        }),
        measureCode: module.codeFor({ ...base, mode: "measure" }),
      }
    })

    expect(result.hostile.source).toBe(result.hostile.source.slice(0, 32000))
    expect(result.hostile.source.length).toBeLessThanOrEqual(32000)
    expect(result.hostile.clamp).toBe("3")
    expect(result.hostile.width).toBe(320)
    expect(result.hostile.height).toBe(180)
    expect(result.observeCode).toContain("observeClamp")
    expect(result.observeCode).toContain("onChange(report)")
    expect(result.observeCode).toContain("controller.disconnect()")
    expect(result.observeCode).toContain('boundary: "word"')
    expect(result.measureCode).toContain("measureClamp")
    expect(result.measureCode).not.toContain("reportDidClamp")
  })
})
