import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

test("fills in, corrects and deletes parts of a profile", async ({ page }) => {
  const email = await signInAsNewUser(page);

  await page.getByRole("button", { name: "Add: Contact details" }).click();
  await expect(page.getByLabel("Email (optional)")).toHaveValue(email);
  await page.getByLabel("Full name").fill("Ана Петрова");
  await page.getByRole("button", { name: "Save" }).click();
  const contact = page.getByRole("region", { name: "Contact details" });
  await expect(contact.getByText("Ана Петрова")).toBeVisible();

  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Employer (optional)").fill("Acme");
  await page.getByLabel("Start (optional)").fill("5/2021");
  await page.getByLabel("End (optional)").fill("2019");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Job title")).toBeFocused();
  await expect(page.getByLabel("Job title")).toHaveAccessibleDescription("Fill this in.");

  await page.getByLabel("Job title").fill("Developer");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The end is before the start.")).toBeVisible();

  await page.getByLabel("I still do this").check();
  await page.getByLabel("What you did and achieved").fill("• Built the shop\n• Helped the team");
  await page.getByRole("button", { name: "Save" }).dblclick();
  const jobs = page.getByRole("region", { name: "Work experience" });
  await expect(jobs.getByText("Acme · 05/2021 – present")).toBeVisible();
  await expect(jobs.getByRole("heading", { level: 3 })).toHaveCount(1);
  await expect(jobs.getByText("Helped the team")).toBeVisible();

  await jobs.getByRole("button", { name: "Edit Developer" }).click();
  await page.getByLabel("Job title").fill("Lead developer");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(jobs.getByRole("heading", { name: "Lead developer" })).toBeVisible();

  await page.reload();
  await expect(jobs.getByRole("heading", { name: "Lead developer" })).toBeVisible();

  await jobs.getByRole("button", { name: "Delete Lead developer" }).click();
  await jobs.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(jobs.getByRole("heading", { level: 3 })).toHaveCount(0);
});

test("the profile and its forms are accessible in Macedonian", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/mk/profile");
  await page.getByRole("button", { name: "Додај: Јазици" }).click();
  await page.getByLabel("Назив").fill("Македонски");
  await page.getByLabel("Ниво").selectOption("native");
  await page.getByRole("button", { name: "Зачувај" }).click();
  await expect(page.getByText("Мајчин јазик")).toBeVisible();

  await page.getByRole("button", { name: "Додај: Образование" }).click();
  await page.getByRole("button", { name: "Зачувај" }).click();
  await expect(page.getByLabel("Степен или квалификација")).toHaveAccessibleDescription(
    "Пополнете го ова поле.",
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
