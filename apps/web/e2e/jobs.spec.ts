import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted answers, so these tests never call the AI.
test("adds a posting and several titles, corrects one and deletes one", async ({ page }) => {
  await signInAsNewUser(page);
  await page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: "Jobs", exact: true })
    .click();
  await expect(page).toHaveURL(/\/en\/jobs$/);
  const jobs = page.getByRole("heading", { level: 2 });

  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Job posting" })).toHaveAccessibleDescription(
    "Fill this in.",
  );
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).dblclick();
  await expect(page.getByText("3+ years of digital marketing experience")).toBeVisible();
  await expect(page.getByText("Lipa Tea Company")).toBeVisible();
  await expect(page.getByText("usual for this job")).toHaveCount(0);

  await page.getByRole("radio", { name: "Only job titles" }).check();
  await page.getByLabel("Job titles", { exact: true }).fill("Shop manager\nBuyer");
  await page.getByLabel("Country you're applying in").selectOption("Macedonia");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(jobs).toHaveCount(4);
  await expect(page.getByText("Experience in a similar job (usual for this job)")).toHaveCount(2);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.getByRole("button", { name: "Edit Digital Marketing Manager" }).click();
  await page.getByLabel("Must have").fill("Google Analytics\nDriving licence");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Driving licence")).toBeVisible();
  await expect(page.getByText("3+ years of digital marketing experience")).toBeHidden();

  await page.getByRole("button", { name: "Delete Buyer" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Buyer" })).toBeHidden();
  await expect(jobs).toHaveCount(3);
});

test("starts with Macedonia and a Macedonian CV in Macedonian", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/mk/jobs");
  await expect(page.getByLabel("Земја во која аплицирате")).toHaveValue("MK");
  await expect(page.getByLabel("Јазик на CV")).toHaveValue("mk");
});
