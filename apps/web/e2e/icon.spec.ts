import { expect, test } from "@playwright/test";

test("has an icon for the tab and the home screen in both languages", async ({ page }) => {
  for (const language of ["en", "mk"]) {
    await page.goto(`/${language}`);
    for (const rel of ["icon", "apple-touch-icon"]) {
      const href = await page.locator(`link[rel="${rel}"]`).last().getAttribute("href");
      const response = await page.request.get(href ?? "");
      expect(response.headers()["content-type"]).toMatch(/^image\//);
    }
  }
});
