import { expect, type Page } from "@playwright/test";

/** Uses the main menu, which is behind a button on a phone. */
export async function chooseInMenu(page: Page, name: string): Promise<void> {
  const header = page.getByRole("banner");
  const menu = header.getByRole("button", { name: "Menu" });
  const signOut = header.getByRole("button", { name: "Sign out" });
  await expect(menu.or(signOut)).toBeVisible();
  if (await menu.isVisible()) await menu.click();
  await header
    .getByRole("link", { name, exact: true })
    .or(header.getByRole("button", { name, exact: true }))
    .click();
}

/** Opens one of the parts beside the CV. */
export async function openPart(page: Page, name: string | RegExp): Promise<void> {
  await page
    .getByRole("navigation", { name: "Parts of this page" })
    .getByRole("button", { name })
    .click();
}
