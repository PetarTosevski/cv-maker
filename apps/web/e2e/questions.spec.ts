import AxeBuilder from "@axe-core/playwright";
import { sampleCvText, samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { openPart } from "./menu";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted answers, so this test never calls the AI.
test("tells their story, answers a question, and picks the XYZ style", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await page.getByLabel("Your experience").fill(sampleCvText);
  await page.getByRole("button", { name: "Sort it into my profile" }).click();
  await page.getByRole("button", { name: /^Add 9 entries/ }).click();

  const questions = page.getByRole("region", { name: "Make your lines stronger" });
  await questions.getByRole("button", { name: "Ask me questions" }).click();
  const field = questions.getByRole("textbox", { name: /^How many\? \(Served customers/ });
  await expect(field).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await questions.getByRole("button", { name: /^Skip: How many\? \(Planned/ }).click();
  await expect(questions.getByRole("textbox", { name: /\(Planned/ })).toBeHidden();
  await field.fill("about 60 a day");
  await questions.getByRole("button", { name: "Save answer" }).click();
  const work = page.getByRole("region", { name: "Work experience" });
  await expect(work.getByText("You told us: about 60 a day")).toBeVisible();
  await expect(questions.getByText("There's nothing left to ask right now.")).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();
  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByRole("heading", { name: "Marketing Specialist" })).toBeVisible();
  await openPart(page, "Settings");
  await page.getByRole("radio", { name: "Results first (Google XYZ)" }).check();
  await expect(page.getByText("1 line has no number")).toBeVisible();
  await page.getByRole("button", { name: "Write the lines again" }).click();
  await expect(page.getByRole("button", { name: "Write the lines again" })).toBeHidden();
  await expect(cv.getByRole("heading", { name: "Marketing Specialist" })).toBeVisible();
});
