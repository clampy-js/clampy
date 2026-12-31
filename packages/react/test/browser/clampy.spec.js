import { expect, test } from "@playwright/test";

test("clamps long content to the configured number of lines", async ({ page }) => {
  await page.goto("/");

  const content = page.locator("#clampy-demo");
  await expect(content).toHaveCSS("opacity", "1");
  await expect(content).toContainText("…");

  const initial = await content.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    text: element.textContent
  }));

  expect(initial.text.length).toBeLessThan(400);
  expect(initial.height).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Show one more line" }).click();
  await expect(content).toContainText("…");

  const expanded = await content.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    text: element.textContent
  }));
  expect(expanded.text.length).toBeGreaterThanOrEqual(initial.text.length);
  expect(expanded.height).toBeGreaterThanOrEqual(initial.height);
});
