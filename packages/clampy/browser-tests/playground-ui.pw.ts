import { expect, test } from "@playwright/test"

test("theme follows the system unless the user saves an override", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/demo/")
  const picker = page.getByRole("combobox", { name: "Theme" })
  const root = page.locator("html")
  await expect(picker).toHaveValue("system")
  await expect(root).toHaveCSS("color-scheme", "dark")
  await picker.selectOption("light")
  await page.reload()
  await expect(picker).toHaveValue("light")
  await expect(root).toHaveCSS("color-scheme", "light")
  await picker.selectOption("dark")
  await page.emulateMedia({ colorScheme: "light" })
  await expect(root).toHaveCSS("color-scheme", "dark")
  await picker.selectOption("system")
  await expect(root).toHaveCSS("color-scheme", "light")
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(root).toHaveCSS("color-scheme", "dark")
})

test("playground reconnects the observer and shares the measurement", async ({
  page,
  context,
  browserName,
}) => {
  await page.addInitScript(() => {
    const clipboard = navigator.clipboard
    if (!clipboard) return
    const copiedTexts: string[] = []
    Object.defineProperty(window, "__copiedTexts", { value: copiedTexts })
    const writeText = clipboard.writeText.bind(clipboard)
    clipboard.writeText = async (text) => {
      copiedTexts.push(text)
      return writeText(text)
    }
  })
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
  }
  await page.goto("/demo/")
  await expect(page.locator("#observe-strip")).toBeHidden()
  await page.locator('[data-mode="observe"]').click()
  await expect(page.locator("#observe-strip")).toBeVisible()
  await page.locator("#preview-toggle").click()
  await expect(page.locator("#stage-status")).toHaveText("Observer paused")
  await page.locator("#observer-refresh").click()
  await expect(page.locator("#stage-status")).toHaveText("Observer live")
  await page.locator("#observer-disconnect").click()
  const sourceInput = page.locator("#source-input")
  await expect(page.locator("#summary")).toHaveText(await sourceInput.inputValue())
  await page.locator("#observer-refresh").click()
  await expect(page.locator("#stage-status")).toHaveText("Observer live")
  await page.locator('[data-mode="measure"]').click()
  const source = "東京 👩🏽‍💻 café ".repeat(12).trim()
  await page.locator("#source-input").fill(source)
  await expect(page.locator("#summary")).toHaveText(source)
  await expect(page.locator("#report-clamped")).toHaveText("true")
  const copiedTexts = () =>
    page.evaluate(() => {
      const store = (globalThis as { __copiedTexts?: string[] }).__copiedTexts
      return store ? [...store] : []
    })
  await page.locator("#copy-code-button").click()
  await expect.poll(async () => (await copiedTexts())[0] ?? "").toContain("measureClamp")
  await expect(page.locator("#live-region")).toHaveText("JS copied")
  await page.locator("#share-button").click()
  await expect(page.locator("#share-button")).toHaveText("Link copied")
  await expect.poll(async () => (await copiedTexts()).at(-1) ?? "").toContain("#")
  const url = (await copiedTexts()).at(-1) ?? ""
  await page.goto("about:blank")
  await page.goto(url)
  await expect(page.locator("#source-input")).toHaveValue(source)
  await expect(page.locator('[data-mode="measure"]')).toHaveAttribute("aria-pressed", "true")
})
