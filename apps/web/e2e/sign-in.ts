import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { signInCode } from "./sign-in-code";

/** Signs a new account in through the real screens, in English. Returns its email. */
export async function signInAsNewUser(page: Page): Promise<string> {
  const email = `${randomUUID()}@example.com`;
  await signInWith(page, email);
  return email;
}

export async function signInWith(page: Page, email: string): Promise<void> {
  await page.goto("/en/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill(await codeOnceSent(page, email));
  await page.getByRole("main").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en\/profile$/);
}

async function codeOnceSent(page: Page, email: string): Promise<string> {
  await expect(page.getByRole("heading", { name: "Enter the 6-digit code" })).toBeVisible();
  return signInCode(email);
}
