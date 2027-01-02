import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

test("switches between English and Macedonian", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A CV for each job you apply for",
  );

  await page.getByRole("button", { name: "Language: English" }).click();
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

for (const [address, title] of [
  ["/en/nowhere", "We couldn't find this page"],
  ["/mk/nowhere/at-all", "Не ја најдовме оваа страница"],
] as const) {
  test(`explains an unknown address (${address})`, async ({ page }) => {
    const response = await page.goto(address);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  });
}

test("explains what happens to the data before anyone signs in", async ({ page }) => {
  await page.goto("/en/sign-in");
  await page.getByRole("link", { name: "How we handle your data" }).click();
  await expect(page).toHaveURL(/\/en\/privacy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page.getByRole("heading", { name: "What the AI gets" })).toBeVisible();
});

for (const address of ["/en", "/mk", "/en/privacy", "/mk/privacy"]) {
  test(`has no accessibility violations (${address})`, async ({ page }) => {
    await page.goto(address);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

test("leads someone signed in to their profile instead of signing in again", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/en");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Go to your profile" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Sign in to start" })).toHaveCount(0);
  await main.getByRole("link", { name: "Go to your profile" }).click();
  await expect(page).toHaveURL(/\/en\/profile$/);
});
