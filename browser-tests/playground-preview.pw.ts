import { expect, test } from "@playwright/test"

const longText = (
  "Alpha bravo charlie delta echo foxtrot golf hotel india juliett kilo " +
  "lima mike november oscar papa quebec romeo sierra tango uniform."
)

test("preview mounts Clampy, compares native CSS, and exposes a toggle", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async (source) => {
    const { mountPreview } = await import("/demo/preview.js")
    const root = document.createElement("section")
    const target = document.createElement("p")
    const native = document.createElement("p")
    const toggle = document.createElement("button")
    target.id = "summary"
    target.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    native.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    toggle.type = "button"
    toggle.hidden = true
    toggle.textContent = "Read more"
    root.append(target, toggle, native)
    document.body.append(root)

    const reports: Array<{
      original: string
      clamped?: string
      didClamp: boolean
      elapsedMs: number
      expanded: boolean
      error: string
    }> = []
    const state = {
      source,
      html: false,
      mode: "clamp" as const,
      clamp: "2",
      height: 80,
      width: 180,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: [" "],
      search: "binary" as const,
      boundary: "legacy" as const,
      locale: "",
    }
    const preview = mountPreview({
      target,
      native,
      state,
      onResult: (report) => reports.push(report),
    })
    const initial = {
      report: reports[0],
      target: target.textContent,
      nativeClamp: native.style.webkitLineClamp,
      nativeSupported: native.dataset.nativeSupported,
      hidden: toggle.hidden,
      ariaExpanded: toggle.getAttribute("aria-expanded"),
    }

    preview.toggle()
    const expanded = {
      report: reports.at(-1),
      target: target.textContent,
      ariaExpanded: toggle.getAttribute("aria-expanded"),
    }

    preview.toggle()
    const collapsed = {
      report: reports.at(-1),
      target: target.textContent,
      ariaExpanded: toggle.getAttribute("aria-expanded"),
    }
    preview.destroy()
    const afterDestroy = target.textContent
    root.remove()
    return { initial, expanded, collapsed, afterDestroy, reportCount: reports.length }
  }, longText)

  expect(result.initial.report?.error).toBe("")
  expect(result.initial.report?.didClamp).toBe(true)
  expect(result.initial.report?.elapsedMs).toBeGreaterThanOrEqual(0)
  expect(result.initial.target).toMatch(/…$/)
  expect(result.initial.nativeClamp).toBe("2")
  expect(result.initial.nativeSupported).toBe("true")
  expect(result.initial.hidden).toBe(false)
  expect(result.initial.ariaExpanded).toBe("false")
  expect(result.expanded.report?.expanded).toBe(true)
  expect(result.expanded.target).toBe(longText)
  expect(result.expanded.ariaExpanded).toBe("true")
  expect(result.collapsed.report?.expanded).toBe(false)
  expect(result.collapsed.target).toMatch(/…$/)
  expect(result.collapsed.ariaExpanded).toBe("false")
  expect(result.afterDestroy).toBe(longText)
  expect(result.reportCount).toBe(3)
})
test("measure mode keeps the source while reporting a sanitized clamp result", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { mountPreview } = await import("/demo/preview.js")
    const root = document.createElement("section")
    const target = document.createElement("p")
    const native = document.createElement("p")
    target.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    native.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    const longMarkup = (
      "Alpha bravo charlie delta echo foxtrot golf hotel india juliett. "
    ).repeat(8)
    const source =
      `<strong>${longMarkup}</strong>` +
      "<script>window.__unsafe = true</script>"
    const state = {
      source,
      html: true,
      mode: "measure" as const,
      clamp: "2",
      height: 80,
      width: 180,
      truncationChar: "…",
      truncationHTML: `<em data-x="safe"><img src=x onerror="window.__unsafe = true">more</em>`,
      splitOnChars: [" "],
      search: "binary" as const,
      boundary: "legacy" as const,
      locale: "",
    }
    root.append(target, native)
    document.body.append(root)
    let report: any
    const preview = mountPreview({ target, native, state, onResult: (value) => { report = value } })
    const sourceAfterMount = target.innerHTML
    preview.refresh()
    const result = {
      report,
      sourceAfterRefresh: target.innerHTML,
      hasScript: target.querySelector("script") !== null,
      hasUnsafeAttribute: target.querySelector("img")?.hasAttribute("onerror") ?? false,
      nativeSupported: native.dataset.nativeSupported,
      nativeUnsupported: native.dataset.nativeUnsupported,
    }
    preview.destroy()
    root.remove()
    return { ...result, sourceAfterMount }
  })

  expect(result.report.error).toBe("")
  expect(result.report.didClamp).toBe(true)
  expect(result.report.clamped).toMatch(/…$/)
  expect(result.sourceAfterMount).toBe(result.sourceAfterRefresh)
  expect(result.sourceAfterMount).toContain("<strong>")
  expect(result.hasScript).toBe(false)
  expect(result.hasUnsafeAttribute).toBe(false)
  expect(result.nativeSupported).toBe("false")
  expect(result.nativeUnsupported).toContain("mode:measure")
})

test("observe mode reports synchronously and pauses after restore", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async (source) => {
    const { mountPreview } = await import("/demo/preview.js")
    const root = document.createElement("section")
    const target = document.createElement("p")
    const native = document.createElement("p")
    target.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    native.style.cssText = "display:block;width:180px;margin:0;font:16px/20px Arial,sans-serif"
    root.append(target, native)
    document.body.append(root)
    const reports: Array<{ expanded: boolean; error: string; didClamp: boolean }> = []
    const state = {
      source,
      html: false,
      mode: "observe" as const,
      clamp: "2",
      height: 80,
      width: 180,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: [" "],
      search: "linear" as const,
      boundary: "legacy" as const,
      locale: "",
    }
    const preview = mountPreview({
      target,
      native,
      state,
      onResult: (report) => reports.push(report),
    })
    const initialCount = reports.length
    preview.restore()
    const restored = target.textContent
    const pausedCount = reports.length
    preview.refresh()
    const refreshed = target.textContent
    const finalCount = reports.length
    const nativeSupport = native.dataset.nativeSupported
    preview.destroy()
    root.remove()
    return { initialCount, pausedCount, finalCount, restored, refreshed, nativeSupport, reports }
  }, longText)

  expect(result.initialCount).toBe(1)
  expect(result.pausedCount).toBe(2)
  expect(result.restored).toBe(longText)
  expect(result.refreshed).toMatch(/…$/)
  expect(result.finalCount).toBe(3)
  expect(result.nativeSupport).toBe("false")
  expect(result.reports.every((report) => report.error === "")).toBe(true)
})

