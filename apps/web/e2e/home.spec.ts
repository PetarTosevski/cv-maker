import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("switches between English and Macedonian", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A CV for each job you apply for",
  );

  await page.getByRole("link", { name: "Македонски" }).click();
  await expect(page).toHaveURL(/\/mk$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "CV за секоја работа за која аплицирате",
  );
});

test.describe("with a Macedonian browser", () => {
  test.use({ locale: "mk-MK" });

  test("opens in Macedonian", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/mk$/);
  });
});

for (const locale of ["en", "mk"]) {
  test(`has no accessibility violations (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}
