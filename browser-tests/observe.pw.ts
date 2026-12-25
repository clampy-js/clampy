import { test, expect } from "@playwright/test"

const text = "Alpha bravo charlie delta echo foxtrot golf hotel india juliett kilo lima mike november oscar papa quebec romeo. ".repeat(4)

test("reflows from the full source when the width grows and shrinks", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async (text) => {
    const { observeClamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;top:0;width:180px;margin:0;border:2px solid transparent;font:16px/20px Arial,sans-serif;"
    fixture.textContent = text
    document.body.append(fixture)

    const original = fixture.innerHTML
    const reports: Array<{ clamped: string; didClamp: boolean }> = []
    const observer = observeClamp(fixture, {
      clamp: "2",
      onChange(report) {
        reports.push({ clamped: report.clamped, didClamp: report.didClamp })
      },
    })

    async function waitForReports(count: number) {
      for (let attempt = 0; attempt < 30 && reports.length < count; attempt++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      }
    }

    const initial = fixture.innerHTML
    fixture.style.width = "520px"
    await waitForReports(2)
    const grown = fixture.innerHTML
    fixture.style.width = "120px"
    await waitForReports(3)
    const shrunk = fixture.innerHTML
    observer.destroy()

    return {
      original,
      initial,
      grown,
      shrunk,
      restored: fixture.innerHTML,
      reportCount: reports.length,
      reports,
    }
  }, text)

  expect(result.initial).not.toBe(result.original)
  expect(result.grown).not.toBe(result.initial)
  expect(result.grown.length).toBeGreaterThan(result.initial.length)
  expect(result.shrunk).not.toBe(result.grown)
  expect(result.shrunk.length).toBeLessThan(result.grown.length)
  expect(result.restored).toBe(result.original)
  expect(result.reportCount).toBeGreaterThanOrEqual(3)
  expect(result.reports.every((report) => report.didClamp)).toBe(true)
})

test("restore pauses until refresh and destroy cleans up", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async (text) => {
    const { observeClamp } = await import("/src/observe.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;top:0;width:180px;margin:0;border:2px solid transparent;font:16px/20px Arial,sans-serif;"
    fixture.textContent = text
    document.body.append(fixture)

    const original = fixture.innerHTML
    let changes = 0
    const observer = observeClamp(fixture, {
      clamp: "2",
      onChange() {
        changes++
      },
    })
    const afterInitial = changes

    observer.restore()
    const afterRestore = fixture.innerHTML
    fixture.style.width = "120px"
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const whilePaused = { html: fixture.innerHTML, changes }

    observer.refresh()
    const afterRefresh = { html: fixture.innerHTML, changes }
    observer.destroy()
    const afterDestroy = { html: fixture.innerHTML, changes }

    fixture.style.width = "520px"
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    return { original, afterInitial, afterRestore, whilePaused, afterRefresh, afterDestroy, changes }
  }, text)

  expect(result.afterInitial).toBe(1)
  expect(result.afterRestore).toBe(result.original)
  expect(result.whilePaused).toEqual({ html: result.original, changes: 1 })
  expect(result.afterRefresh.html).not.toBe(result.original)
  expect(result.afterRefresh.changes).toBe(2)
  expect(result.afterDestroy).toEqual({ html: result.original, changes: 2 })
  expect(result.changes).toBe(2)
})

test("refreshes when the document font set reports a completed load", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async (text) => {
    const { observeClamp } = await import("/src/observe.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;top:0;width:180px;margin:0;border:2px solid transparent;font:16px/20px Arial,sans-serif;"
    fixture.textContent = text
    document.body.append(fixture)

    let changes = 0
    const observer = observeClamp(fixture, {
      clamp: "2",
      onChange() {
        changes++
      },
    })
    const before = changes
    document.fonts.dispatchEvent(new Event("loadingdone"))
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    observer.destroy()
    return { before, after: changes }
  }, text)

  expect(result.before).toBe(1)
  expect(result.after).toBe(2)
})
