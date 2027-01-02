import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { chooseInMenu } from "./menu";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted results, so this test never calls the job search service.
test("finds jobs in two places and adds one with its ad", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await chooseInMenu(page, "Find jobs");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByLabel("Position")).toHaveAccessibleDescription("Fill this in.");

  await page.getByLabel("Position").fill("Cook");
  await page.getByRole("group", { name: "Place 1" }).getByLabel(/^City/).fill("Leeds");
  await page.getByRole("button", { name: "Add another place" }).click();
  await page.getByRole("group", { name: "Place 2" }).getByLabel("Country").selectOption("Austria");
  await page.getByRole("button", { name: "Search" }).click();

  const leeds = page.getByRole("region", { name: "Leeds, United Kingdom" });
  await expect(leeds.getByText("12 jobs")).toBeVisible();
  await expect(leeds.getByText("£30,000 to £35,000 a year")).toBeVisible();
  await expect(leeds.getByRole("heading", { level: 3 })).toHaveCount(10);
  await expect(page.getByRole("region", { name: "Austria" }).getByText("12 jobs")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await leeds.getByRole("button", { name: "Show more in Leeds" }).click();
  await expect(leeds.getByRole("heading", { level: 3 })).toHaveCount(12);

  await leeds.getByRole("button", { name: "Add this job: Cook 1", exact: true }).click();
  await leeds.getByLabel("Text of the ad").fill(samplePosting);
  await leeds.getByRole("button", { name: "Add to my jobs" }).click();
  await expect(leeds.getByText("Added to your jobs.")).toBeVisible();

  await chooseInMenu(page, "Jobs");
  await expect(page.getByText("3+ years of digital marketing experience")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the ad (new tab)" })).toHaveAttribute(
    "href",
    /^https:\/\/www\.adzuna\.co\.uk\//,
  );
});

test("adds a job in Macedonia without copying its ad", async ({ page }) => {
  test.slow();
  await signInAsNewUser(page);
  await chooseInMenu(page, "Find jobs");
  await page.getByLabel("Position").fill("Cook");
  await page.getByRole("group", { name: "Place 1" }).getByLabel("Country").selectOption("MK");
  await page.getByRole("button", { name: "Search" }).click();
  const found = page.getByRole("region", { name: "Macedonia" });
  await expect(found.getByRole("link", { name: "Jobs by kariera.mk" }).first()).toBeVisible();
  await found.getByRole("button", { name: "Add this job: Cook 1", exact: true }).click();
  await expect(found.getByLabel("Text of the ad")).toBeHidden();
  await found.getByRole("button", { name: "Add to my jobs" }).click();
  await expect(found.getByText("Added to your jobs.")).toBeVisible();
});

test("points elsewhere for a country nobody covers, and takes the link of a job found there", async ({
  page,
}) => {
  test.slow();
  await signInAsNewUser(page);
  await chooseInMenu(page, "Find jobs");
  await page.getByLabel("Position").fill("Cook");
  await page.getByRole("group", { name: "Place 1" }).getByLabel("Country").selectOption("Iceland");
  await page.getByRole("button", { name: "Search" }).click();
  const iceland = page.getByRole("region", { name: "Iceland" });
  await expect(iceland.getByText("We can't search in this country yet.")).toBeVisible();
  await expect(iceland.getByRole("link", { name: "Search on EURES (new tab)" })).toHaveAttribute(
    "href",
    /keywordsEverywhere=Cook/,
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page
    .getByRole("textbox", { name: "Link to the posting" })
    .fill("https://jobs.example.com/cook");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Added to your jobs.")).toBeVisible();
});
