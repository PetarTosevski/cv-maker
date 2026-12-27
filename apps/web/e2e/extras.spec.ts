import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { readCvFile } from "@cv/cv-import";
import { expect, test } from "@playwright/test";
import { openPart } from "./menu";
import { signInAsNewUser } from "./sign-in";

const picture = fileURLToPath(
  new URL("../../../packages/cv-render/fixtures/photo.jpg", import.meta.url),
);

// Accounts at example.com get scripted answers, so this test never calls the AI.
test("adds personal details where the country allows them, and only when asked", async ({
  page,
}) => {
  test.slow();
  await signInAsNewUser(page);
  await page.getByRole("button", { name: "Add: Contact details" }).click();
  await page.getByLabel("Full name").fill("Elena Markova");
  await page.getByLabel("Date of birth (optional)").fill("1990-03-12");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Choose a photo").setInputFiles(picture);
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();
  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Job title").fill("Baker");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Baker" })).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("radio", { name: "Only job titles" }).check();
  await page.getByLabel("Job titles", { exact: true }).fill("Pastry chef");
  await page.getByLabel("Country you're applying in").selectOption("Italy");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Pastry chef" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByRole("heading", { name: "Baker" })).toBeVisible();
  await expect(cv.getByRole("img")).toBeHidden();
  await expect(cv.getByText("12 March 1990")).toBeHidden();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await openPart(page, "Settings");
  await page.getByRole("checkbox", { name: "Show my photo" }).check();
  await expect(cv.getByRole("img", { name: "Your photo" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Show my date of birth" }).check();
  await expect(cv.getByText("12 March 1990")).toBeVisible();
  await page.getByRole("checkbox", { name: "Add the line about personal data" }).check();
  await expect(cv.getByText(/^Autorizzo il trattamento/)).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PDF" }).click(),
  ]);
  const read = await readCvFile(new Uint8Array(await readFile(await download.path())));
  // Beside the photo the contact line breaks in two.
  const text = read.replace(/\s+/g, " ");
  expect(text).toContain("Date of birth: 12 March 1990");
  expect(text).toContain("Autorizzo il trattamento");
});
