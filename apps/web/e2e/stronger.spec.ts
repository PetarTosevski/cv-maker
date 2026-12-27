import AxeBuilder from "@axe-core/playwright";
import { sampleCvText, samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted questions, so this test never calls the AI.
test("makes a line stronger in the profile and in a CV", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await page.getByLabel("Your experience").fill(sampleCvText);
  await page.getByRole("button", { name: "Sort it into my profile" }).click();
  await page.getByRole("button", { name: /^Add 9 entries/ }).click();

  const work = page.getByRole("region", { name: "Work experience" });
  await work.getByRole("button", { name: /^Make this stronger: Served customers/ }).click();
  const panel = page.getByRole("group", { name: /^Make this stronger/ });
  await expect(panel.getByLabel("How many?")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await panel.getByRole("button", { name: "Continue" }).click();
  await expect(panel.getByText("Answer at least one question.")).toBeVisible();
  await panel.getByLabel("How many?").fill("about 60 a day");
  await panel.getByRole("button", { name: "Continue" }).click();
  await expect(panel.getByLabel("How often?")).toBeVisible();
  await panel.getByRole("button", { name: "Continue" }).click();
  await expect(panel.getByLabel("New line")).toHaveValue(/^Served customers.*: about 60 a day$/);
  await panel.getByLabel("New line").fill("Served about 60 customers a day");
  await panel.getByRole("button", { name: "Use this line" }).click();
  await expect(panel).toBeHidden();
  await expect(work.getByText("Served about 60 customers a day")).toBeVisible();
  await expect(work.getByText("You told us: about 60 a day")).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();
  const cv = page.getByRole("region", { name: "Your CV" });
  await cv.getByRole("button", { name: /^Ran the company/ }).click();
  await page.getByRole("button", { name: /^Make this stronger: Ran the company/ }).click();
  await panel.getByLabel("How many?").fill("three channels");
  await panel.getByRole("button", { name: "Continue" }).click();
  await expect(panel.getByLabel("How often?")).toBeVisible();
  await panel.getByRole("button", { name: "Continue" }).click();
  await panel.getByLabel("New line").fill("Ran three social media channels");
  await panel.getByRole("button", { name: "Use this line" }).click();
  await expect(cv.getByText("Ran three social media channels")).toBeVisible();
  await expect(page.getByText("Your profile or this job has changed")).toBeHidden();
});
