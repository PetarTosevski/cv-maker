import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseInMenu } from "./menu";
import { signInAsNewUser, signInWith } from "./sign-in";

test("downloads all data, then deletes the account for good", async ({ page }) => {
  test.slow();
  const email = await signInAsNewUser(page);
  await page.getByRole("button", { name: "Add: Skills" }).click();
  await page.getByLabel("Name").fill("Juggling");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Juggling" })).toBeVisible();

  await chooseInMenu(page, "Account");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download my data" }).click(),
  ]);
  const data = JSON.parse(await readFile(await download.path(), "utf8")) as object;
  expect(data).toMatchObject({ email, entries: [{ details: { name: "Juggling" } }], cvs: [] });

  await page.getByRole("button", { name: "Delete my account…" }).click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByLabel("Your email address").fill("someone.else@example.com");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("That isn't the email address of this account.")).toBeVisible();
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page).toHaveURL(/\/en\/sign-in$/);

  // The same address starts again with an empty account.
  await signInWith(page, email);
  await expect(page.getByText("Add your name and how to reach you.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Juggling" })).toBeHidden();
});

test("keeps what the app costs to its owner", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/en/account");
  await expect(page.getByRole("heading", { name: "Download your data" })).toBeVisible();
  await expect(page.getByRole("link", { name: "What the AI costs" })).toBeHidden();
  await page.goto("/en/usage");
  await expect(page.getByText("This page is only for the owner of the app.")).toBeVisible();
  await expect(page.getByRole("table")).toBeHidden();
});
