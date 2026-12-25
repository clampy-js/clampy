import { test, expect } from "@playwright/test"

test("measures plain content without changing the source", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp, measureClamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText =
      "box-sizing:border-box;display:block;position:absolute;left:-10000px;" +
      "top:0;width:180px;margin:0;font:16px/20px Arial,sans-serif;"
    fixture.textContent =
      "Alpha bravo charlie delta echo foxtrot golf hotel india juliett kilo " +
      "lima mike november oscar papa quebec romeo."
    document.body.append(fixture)

    const expectedFixture = fixture.cloneNode(true) as HTMLElement
    expectedFixture.style.left = "-11000px"
    document.body.append(expectedFixture)

    const originalHTML = fixture.innerHTML
    const originalChild = fixture.firstChild
    const originalHeight = fixture.scrollHeight
    let clicks = 0
    fixture.addEventListener("click", () => clicks++)

    const measured = measureClamp(fixture, { clamp: "2" })
    const expected = clamp(expectedFixture, { clamp: "2", reportDidClamp: true })
    fixture.click()

    const result = {
      measured,
      expected,
      html: fixture.innerHTML,
      sameChild: fixture.firstChild === originalChild,
      height: fixture.scrollHeight,
      originalHeight,
      clicks,
    }
    fixture.remove()
    expectedFixture.remove()
    return result
  })

  expect(result.measured).toEqual(result.expected)
  expect(result.measured.didClamp).toBe(true)
  expect(result.measured.clamped).toMatch(/…$/)
  expect(result.html).toBe(result.measured.original)
  expect(result.sameChild).toBe(true)
  expect(result.height).toBe(result.originalHeight)
  expect(result.clicks).toBe(1)
})

test("matches clamp for styled nested content", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { clamp, measureClamp } = await import("/src/clampy.ts")
    const styles = document.createElement("style")
    styles.textContent = `
      .measure-scope { width: 244px; padding: 8px; font: 16px/20px Arial, sans-serif; }
      .measure-target { margin: 0; padding: 2px 4px; color: rgb(30, 60, 90); }
      .measure-target em { font-weight: 700; letter-spacing: 1px; }
      .measure-target strong { background: rgb(240, 240, 180); }
    `
    document.head.append(styles)

    function createFixture(left: string) {
      const scope = document.createElement("div")
      scope.className = "measure-scope"
      scope.style.position = "absolute"
      scope.style.left = left
      scope.style.top = "0"
      scope.innerHTML =
        '<p class="measure-target">Alpha <em>bravo charlie</em> delta ' +
        "<strong>echo foxtrot golf</strong> hotel india juliett kilo lima " +
        "mike november oscar papa quebec.</p>"
      document.body.append(scope)
      return scope.firstElementChild as HTMLElement
    }

    const fixture = createFixture("-10000px")
    const expectedFixture = createFixture("-11000px")
    const originalHTML = fixture.innerHTML
    const originalChild = fixture.firstChild
    const measured = measureClamp(fixture, { clamp: "2" })
    const expected = clamp(expectedFixture, { clamp: "2", reportDidClamp: true })

    const result = {
      measured,
      expected,
      html: fixture.innerHTML,
      sameChild: fixture.firstChild === originalChild,
      originalHTML,
      nestedTags: Array.from(fixture.querySelectorAll("em, strong"), (node) => node.tagName),
    }
    fixture.parentElement?.remove()
    expectedFixture.parentElement?.remove()
    styles.remove()
    return result
  })

  expect(result.measured).toEqual(result.expected)
  expect(result.measured.didClamp).toBe(true)
  expect(result.html).toBe(result.originalHTML)
  expect(result.sameChild).toBe(true)
  expect(result.nestedTags).toEqual(["EM", "STRONG"])
})

test("cleans up the temporary mount when clamping throws", async ({ page }) => {
  await page.goto("/demo/")

  const result = await page.evaluate(async () => {
    const { measureClamp } = await import("/src/clampy.ts")
    const fixture = document.createElement("p")
    fixture.style.cssText = "position:absolute;left:-10000px;width:180px;font:16px/20px Arial"
    fixture.textContent = "A long enough sentence to require measuring."
    document.body.append(fixture)

    const originalGetComputedStyle = window.getComputedStyle
    let cloneStylesRead = false
    window.getComputedStyle = ((element: Element, pseudo?: string | null) => {
      if (element !== fixture && !cloneStylesRead) {
        cloneStylesRead = true
        throw new Error("intentional measurement failure")
      }
      return originalGetComputedStyle.call(window, element, pseudo)
    }) as typeof window.getComputedStyle

    let message = ""
    try {
      measureClamp(fixture, { clamp: "2" })
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    } finally {
      window.getComputedStyle = originalGetComputedStyle
    }

    const temporaryMounts = Array.from(document.body.children).filter((node) =>
      node !== fixture && (node as HTMLElement).style.left === "-100000px"
    ).length
    fixture.remove()
    return { message, temporaryMounts }
  })

  expect(result.message).toBe("intentional measurement failure")
  expect(result.temporaryMounts).toBe(0)
})
