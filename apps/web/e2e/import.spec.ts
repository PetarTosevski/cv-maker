import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get a scripted answer, so these tests never call the AI.
const sample = (name: string) =>
  fileURLToPath(new URL(`../../../packages/cv-import/fixtures/${name}`, import.meta.url));

test("imports a CV after the user has checked and corrected it", async ({ page }) => {
  await signInAsNewUser(page);
  await page.getByLabel("Choose a PDF or Word file").setInputFiles(sample("english.pdf"));
  const review = page.getByRole("region", { name: "Check what we found" });
  await expect(review).toBeVisible({ timeout: 20_000 });
  await expect(review.getByText("Increased sales by 40%")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await review.getByRole("checkbox", { name: "Keep Shop Assistant" }).uncheck();
  await review.getByRole("button", { name: "Edit Marketing Specialist" }).click();
  await review.getByLabel("Job title").fill("Senior Marketing Specialist");
  await review.getByRole("button", { name: "Save" }).click();
  await review.getByRole("button", { name: "Add 8 entries to my profile" }).click();

  await expect(review).toBeHidden();
  const jobs = page.getByRole("region", { name: "Work experience" });
  await expect(jobs.getByRole("heading", { level: 3 })).toHaveText(["Senior Marketing Specialist"]);
  await expect(
    page.getByRole("region", { name: "Contact details" }).getByText("Elena Markova"),
  ).toBeVisible();
  await expect(page.getByText("Increased sales by 40%")).toBeHidden();

  await page.getByLabel("Choose a PDF or Word file").setInputFiles(sample("english.docx"));
  await expect(review.getByRole("checkbox", { name: "Keep Canva" })).not.toBeChecked({
    timeout: 20_000,
  });
  await review.getByRole("button", { name: "Discard all" }).click();
  await expect(page.getByLabel("Choose a PDF or Word file")).toBeAttached();
});

test("explains a scanned CV in Macedonian", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/mk/profile");
  await page.getByLabel("Изберете PDF или Word датотека").setInputFiles(sample("scan.pdf"));
  await expect(page.getByText("изгледа како скениран документ")).toBeVisible({ timeout: 20_000 });
});
