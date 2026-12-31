import { test, expect } from "@playwright/test"

type Boundary = "grapheme" | "word" | "sentence"

const fixtures: Array<{
  name: string
  boundary: Boundary
  locale: string
  original: string
  direction?: "rtl"
}> = [
  {
    name: "emoji and combining-mark graphemes",
    boundary: "grapheme",
    locale: "en",
    original: "👩‍🚀 café — 👨‍👩‍👧‍👦 ".repeat(80),
  },
  {
    name: "Japanese words",
    boundary: "word",
    locale: "ja",
    original: "寿司を食べます。東京へ行きます。 ".repeat(80),
  },
  {
    name: "Japanese sentences",
    boundary: "sentence",
    locale: "ja",
    original: "これは最初の文です。次の文もあります。 ".repeat(80),
  },
  {
    name: "RTL words",
    boundary: "word",
    locale: "ar",
    original: "مرحبا بالعالم، هذا نص طويل. ".repeat(80),
    direction: "rtl",
  },
]

for (const fixture of fixtures) {
  test(`truncates ${fixture.name} at Intl.Segmenter boundaries`, async ({ page }) => {
    await page.goto("/demo/")

    const result = await page.evaluate(async ({ boundary, locale, original, direction }) => {
      const { clamp } = await import("/src/clampy.ts")
      const segmenter = new Intl.Segmenter(locale, { granularity: boundary })

      function run(search: "linear" | "binary") {
        const element = document.createElement("p")
        element.style.cssText =
          "position:absolute;left:-10000px;width:180px;margin:0;" +
          "font:16px/20px Arial;overflow-wrap:anywhere"
        if (direction) element.dir = direction
        element.textContent = original
        document.body.append(element)

        const response = clamp(element, {
          clamp: "2",
          boundary,
          locale,
          search,
          reportDidClamp: true,
        })
        const visible = response.clamped.endsWith("…")
          ? response.clamped.slice(0, -1)
          : response.clamped
        const segments = Array.from(segmenter.segment(original), (part) => part.segment)
        const validPrefix = segments.some(
          (_, index) => segments.slice(0, index).join("") === visible
        )

        const output = {
          original: response.original,
          clamped: response.clamped,
          didClamp: response.didClamp,
          validPrefix,
          visibleLength: visible.length,
          text: element.textContent,
        }
        element.remove()
        return output
      }

      return { linear: run("linear"), binary: run("binary") }
    }, fixture)

    expect(result.linear.didClamp).toBe(true)
    expect(result.binary.didClamp).toBe(true)
    expect(result.linear.validPrefix).toBe(true)
    expect(result.binary.validPrefix).toBe(true)
    expect(result.linear.visibleLength).toBeGreaterThan(0)
    expect(result.binary.visibleLength).toBeGreaterThan(0)
    expect(result.binary.clamped).toBe(result.linear.clamped)
    expect(result.binary.text).toBe(result.linear.text)
  })
}

test("boundary segmentation takes precedence over splitOnChars", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp } = await import("/src/clampy.ts")
    const element = document.createElement("p")
    element.style.cssText =
      "position:absolute;left:-10000px;width:180px;margin:0;" +
      "font:16px/20px Arial;overflow-wrap:anywhere"
    const original = "寿司を食べます。東京へ行きます。 ".repeat(80)
    element.textContent = original
    document.body.append(element)

    const response = clamp(element, {
      clamp: "2",
      boundary: "word",
      locale: "ja",
      splitOnChars: ["寿"],
    })
    const visible = response.clamped.slice(0, -1)
    const segmenter = new Intl.Segmenter("ja", { granularity: "word" })
    const segments = Array.from(segmenter.segment(original))
    const validPrefix = segments.some(
      (_, index) => segments.slice(0, index).map((part) => part.segment).join("") === visible
    )
    element.remove()
    return { validPrefix, visibleLength: visible.length, clamped: response.clamped }
  })

  expect(result.validPrefix).toBe(true)
  expect(result.visibleLength).toBeGreaterThan(0)
  expect(result.clamped).toMatch(/…$/)
})

test("falls back to splitOnChars when Intl.Segmenter is unavailable", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp } = await import("/src/clampy.ts")
    const original = "alpha beta gamma delta epsilon ".repeat(80)
    const segmenterDescriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter")

    function run(options: { boundary?: "word"; splitOnChars: string[] }) {
      const element = document.createElement("p")
      element.style.cssText =
        "position:absolute;left:-10000px;width:180px;margin:0;" +
        "font:16px/20px Arial;overflow-wrap:anywhere"
      element.textContent = original
      document.body.append(element)
      const response = clamp(element, { clamp: "2", ...options })
      element.remove()
      return response.clamped
    }

    const legacy = run({ splitOnChars: [" "] })
    Object.defineProperty(Intl, "Segmenter", { configurable: true, value: undefined })
    let fallback: string
    try {
      fallback = run({ boundary: "word", splitOnChars: [" "] })
    } finally {
      if (segmenterDescriptor) Object.defineProperty(Intl, "Segmenter", segmenterDescriptor)
    }
    return { legacy, fallback }
  })

  expect(result.fallback).toBe(result.legacy)
})
