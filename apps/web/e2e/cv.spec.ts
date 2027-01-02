import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { readCvFile } from "@cv/cv-import";
import { expect, test, type Page } from "@playwright/test";
import { openPart } from "./menu";
import { signInAsNewUser } from "./sign-in";

const sample = fileURLToPath(
  new URL("../../../packages/cv-import/fixtures/english.docx", import.meta.url),
);

/** Downloads a file and reads it back the way a hiring system would. */
async function downloadedText(page: Page, button: string): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: button }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^Elena Markova - CV - Digital Marketing Manager\.(pdf|docx)$/,
  );
  return readCvFile(new Uint8Array(await readFile(await download.path())));
}

// Accounts at example.com get scripted answers, so this test never calls the AI.
test("makes a CV for a job, explains it, and lets the user overrule it", async ({ page }) => {
  // The longest path through the app, with two file downloads.
  test.slow();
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

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  // What may claim too much comes first, and locks the downloads.
  const doubts = page.getByRole("region", { name: "Please check these" });
  await expect(doubts.getByRole("heading", { name: "Is “Led” true?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeDisabled();
  await expect(page.getByText("Settle 1 line to unlock downloads")).toBeVisible();
  await doubts.getByRole("button", { name: /^Use my words/ }).click();
  await expect(doubts).toBeHidden();
  await expect(cv.getByText("Planned four product launches")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeEnabled();

  await openPart(page, "Reasons");
  const why = page.getByRole("region", { name: "What's in it and why" });
  await expect(
    why.getByText(/best proof of: 3\+ years of digital marketing/).first(),
  ).toBeVisible();
  const shop = why.getByRole("combobox", {
    name: "What to do with Shop Assistant, Bukva Bookshop",
  });
  await shop.selectOption("Left out");
  await expect(cv.getByRole("heading", { name: "Shop Assistant" })).toBeHidden();
  await expect(why.getByText("You chose this.")).toBeVisible();
  await shop.selectOption("Kept");
  await expect(cv.getByText("Served customers")).toBeVisible();

  // Picking a line in the CV opens its wording.
  await openPart(page, "The job");
  await cv.getByRole("button", { name: /^Looking for work/ }).click();
  await why.getByRole("textbox", { name: "Introduction" }).fill(" ");
  await why.getByRole("button", { name: "Save" }).click();
  await expect(why.getByText("Fill this in.")).toBeVisible();
  await why.getByRole("textbox", { name: "Introduction" }).fill("Marketer who knows shops.");
  await why.getByRole("button", { name: "Save" }).click();
  await expect(cv.getByText("Marketer who knows shops.")).toBeVisible();

  await openPart(page, "Settings");
  await page.getByRole("radio", { name: "Hybrid" }).check();
  await expect(cv.getByRole("heading", { level: 3 }).nth(1)).toHaveText("Skills");
  await page.getByRole("radio", { name: "Europass style" }).check();
  await expect(cv.getByText("Email: elena.markova@example.com")).toBeVisible();
  await page.getByRole("radio", { name: "Hybrid" }).check();
  await expect(cv.getByText("Email: elena.markova@example.com")).toBeHidden();
  for (const kind of ["PDF", "Word"]) {
    const text = await downloadedText(page, `Download ${kind}`);
    expect(text).toContain("Marketer who knows shops.");
    expect(text.indexOf("Copywriting")).toBeLessThan(text.indexOf("Vardar Foods"));
    expect(text).toContain("Planned four product launches with the sales team");
  }

  // On a wide screen everything stands side by side.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(why).toBeVisible();
  const asked = page.getByRole("region", { name: "What the job asks for" });
  await expect(asked.getByText(/^(Strong|Good|Partial|Weak) match$/)).toBeVisible();
  await expect(asked.getByText(/^Shows \d+ of \d+ must-haves?/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Settings" })).toBeVisible();
  const wide = await new AxeBuilder({ page }).analyze();
  expect(wide.violations).toEqual([]);

  await page.goto("/mk/jobs");
  await expect(page.getByText("CV е направено")).toBeVisible();
  await expect(page.getByText(/совпаѓање · Прикажува \d+ од \d+/)).toBeVisible();
  await page.getByRole("link", { name: "Отвори CV за Digital Marketing Manager" }).click();
  await expect(page.getByRole("region", { name: "Вашето CV" })).toBeVisible();

  // The letter is written in the language of the CV; what surrounds it is in the user's.
  const letter = page.getByRole("region", { name: "Мотивациско писмо" });
  await letter.getByRole("button", { name: "Напиши мотивациско писмо" }).click();
  await expect(letter.getByLabel("Вашето писмо")).toHaveValue(/Digital Marketing Manager/);
  await expect(letter.getByText("Проверете ги овие зборови")).toBeVisible();
  await expect(letter.getByRole("button", { name: "Писмото како PDF" })).toBeDisabled();
  await letter.getByRole("button", { name: "Точни се" }).click();
  await expect(letter.getByRole("button", { name: "Писмото како PDF" })).toBeEnabled();
  const macedonian = await new AxeBuilder({ page }).analyze();
  expect(macedonian.violations).toEqual([]);
});

test("writes a cover letter, has its doubts settled, and downloads it", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await page.getByLabel("Choose a PDF or Word file").setInputFiles(sample);
  await page.getByRole("button", { name: /^Add 9 entries/ }).click();
  await expect(page.getByRole("region", { name: "Work experience" })).toContainText(
    "Marketing Specialist",
  );
  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  const letter = page.getByRole("region", { name: "Cover letter" });
  await letter.getByRole("button", { name: "Write a cover letter" }).click();
  const text = letter.getByLabel("Your letter");
  await expect(text).toHaveValue(/I am applying for the job of Digital Marketing Manager\./);
  await expect(text).toHaveValue(/Yours sincerely,\nElena Markova$/);

  // A word that says more than the profile locks the files until it is settled.
  await expect(letter.getByText("“Led”")).toBeVisible();
  const pdf = letter.getByRole("button", { name: "Letter as PDF" });
  await expect(pdf).toBeDisabled();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await text.fill((await text.inputValue()).replace("Led four", "Planned four"));
  await expect(letter.getByText("Save your changes to unlock the downloads.")).toBeHidden();
  await letter.getByRole("button", { name: "Save changes" }).click();
  await expect(letter.getByText("“Led”")).toBeHidden();
  await expect(pdf).toBeEnabled();

  for (const [name, file] of [
    ["Letter as PDF", "pdf"],
    ["Letter as Word", "docx"],
  ] as const) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      letter.getByRole("button", { name }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(
      `Elena Markova - Cover letter - Digital Marketing Manager.${file}`,
    );
    const read = await readCvFile(new Uint8Array(await readFile(await download.path())));
    expect(read.replace(/\s+/g, " ")).toContain("Planned four product launches");
    expect(read).toContain("Elena Markova");
  }
});
