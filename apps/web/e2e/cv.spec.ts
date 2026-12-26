import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

const sample = fileURLToPath(
  new URL("../../../packages/cv-import/fixtures/english.docx", import.meta.url),
);

// Accounts at example.com get scripted answers, so this test never calls the AI.
test("makes a CV for a job, explains it, and lets the user overrule it", async ({ page }) => {
  await signInAsNewUser(page);
  await page.getByLabel("Choose a PDF or Word file").setInputFiles(sample);
  await page.getByRole("button", { name: /^Add 9 entries/ }).click();
  const work = page.getByRole("region", { name: "Work experience" });
  await expect(work.getByText("Marketing Specialist")).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByRole("heading", { name: "Elena Markova" })).toBeVisible();
  await expect(cv.getByRole("heading", { name: "Marketing Specialist" })).toBeVisible();
  await expect(cv.getByText("Macedonian (native), English (C1)")).toBeVisible();

  const why = page.getByRole("region", { name: "What's in it and why" });
  await expect(
    why.getByText(/best proof of: 3\+ years of digital marketing/).first(),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  const doubts = page.getByRole("region", { name: "Please check these" });
  await expect(doubts.getByText("May be more than you said: “Led”")).toBeVisible();
  await doubts.getByRole("button", { name: /^Use my words/ }).click();
  await expect(doubts).toBeHidden();
  await expect(cv.getByText("Planned four product launches")).toBeVisible();

  const shop = why.getByRole("combobox", {
    name: "What to do with Shop Assistant, Bukva Bookshop",
  });
  await shop.selectOption("Leave out");
  await expect(cv.getByRole("heading", { name: "Shop Assistant" })).toBeHidden();
  await expect(why.getByText("Left out. You chose this.")).toBeVisible();
  await shop.selectOption("Keep");
  await expect(cv.getByText("Served customers")).toBeVisible();

  const wording = page.getByRole("region", { name: "The wording" });
  await wording.getByRole("button", { name: /^Edit: Looking for work/ }).click();
  await wording.getByLabel("Introduction").fill("Marketer who knows shops.");
  await wording.getByRole("button", { name: "Save" }).click();
  await expect(cv.getByText("Marketer who knows shops.")).toBeVisible();

  await page.goto("/mk/jobs");
  await page.getByRole("link", { name: "Отвори CV за Digital Marketing Manager" }).click();
  await expect(page.getByRole("heading", { name: "Што има во него и зошто" })).toBeVisible();
});
