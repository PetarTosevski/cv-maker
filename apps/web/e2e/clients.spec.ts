import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test, type Page } from "@playwright/test";
import { signInAsNewUser } from "./sign-in";

async function addJob(page: Page, client: string, dates: [string, string | null], did: string) {
  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Job title").fill("Analyst");
  await page.getByLabel("Employer (optional)").fill("Acme Consulting");
  await page.getByLabel("Client (optional)").fill(client);
  await page.getByLabel("Start (optional)").fill(dates[0]);
  if (dates[1] === null) await page.getByLabel("I still do this").check();
  else await page.getByLabel("End (optional)").fill(dates[1]);
  await page.getByLabel("What you did and achieved").fill(did);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("region", { name: "Work experience" }).getByText(did)).toBeVisible();
}

// Accounts at example.com get scripted answers, so this test never calls the AI.
test("shows work for two clients of one employer under that employer once", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await addJob(page, "Nova Bank", ["02/2021", "06/2022"], "Reported in Google Analytics");
  await addJob(page, "Shopko", ["07/2022", null], "Measured sales with Google Analytics");
  const work = page.getByRole("region", { name: "Work experience" });
  await expect(work.getByText("Nova Bank")).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByRole("heading", { name: "Analyst" })).toHaveCount(1);
  await expect(cv.getByText("Acme Consulting")).toHaveCount(1);
  // The employer's dates run from the first client to the last.
  await expect(cv.getByText("02/2021 – present")).toBeVisible();
  await expect(cv.getByRole("heading", { level: 5 })).toHaveText(["Shopko", "Nova Bank"]);
  await expect(cv.getByText("02/2021 – 06/2022")).toBeVisible();
  await expect(cv.getByRole("listitem")).toHaveText([
    "Measured sales with Google Analytics",
    "Reported in Google Analytics",
  ]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
