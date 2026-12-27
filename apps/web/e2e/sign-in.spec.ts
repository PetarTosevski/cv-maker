import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseInMenu } from "./menu";
import { signInCode } from "./sign-in-code";

test("signs in with an emailed code, stays signed in, and signs out", async ({ page }) => {
  const email = `${randomUUID()}@example.com`;
  let sawErrorPage = false;
  await page.exposeFunction("errorPageSeen", () => (sawErrorPage = true));
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector("h1")?.textContent === "Something went wrong")
        void (window as unknown as { errorPageSeen: () => Promise<void> }).errorPageSeen();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/en/profile");
  await expect(page).toHaveURL(/\/en\/sign-in$/);

  await page.getByLabel("Email").fill(`  ${email.toUpperCase()} `);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByRole("heading", { name: "Enter the 6-digit code" })).toBeVisible();

  const code = await signInCode(email);
  await page.getByLabel("6-digit code").fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That code didn't work.")).toBeVisible();

  await page.getByLabel("6-digit code").fill(`${code.slice(0, 3)} ${code.slice(3)}`);
  await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en\/profile$/);
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await page.reload();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await chooseInMenu(page, "Sign out");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  expect(sawErrorPage).toBe(false);
  await page.goto("/en/profile");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
});

test("explains an address that is not an email", async ({ page }) => {
  await page.goto("/mk/sign-in");
  await page.getByLabel("Е-пошта").fill("ana");
  await page.getByRole("button", { name: "Испрати код" }).click();
  await expect(page.getByText("Внесете целосна адреса")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
