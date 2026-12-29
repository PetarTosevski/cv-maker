import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { chooseInMenu } from "./menu";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted answers, so these tests never call the AI.
test("adds a posting and several titles, corrects one and deletes one", async ({ page }) => {
  await signInAsNewUser(page);
  await chooseInMenu(page, "Jobs");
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
  await expect(page.getByText("usual for this job", { exact: true })).toHaveCount(4);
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

test("adds a job from a link, and says what to do when the page can't be read", async ({
  page,
}) => {
  await signInAsNewUser(page);
  await page.goto("/en/jobs");
  await page.getByRole("radio", { name: "A link to the posting" }).check();
  const link = page.getByRole("textbox", { name: "Link to the posting" });
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(link).toHaveAccessibleDescription("Fill this in.");

  await link.fill("https://www.linkedin.com/jobs/search/?keywords=marketing");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("On LinkedIn we can only open the page of one job")).toBeVisible();
  await expect(link).toHaveValue("https://www.linkedin.com/jobs/search/?keywords=marketing");

  // A page that can't be read: the text is pasted under the link, which stays with the job.
  await link.fill("https://unreadable.example.com/jobs/1");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("We couldn't read a posting from that page.")).toBeVisible();
  const text = page.getByRole("textbox", { name: "Text of the posting" });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await text.fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const ads = page.getByRole("link", { name: "Open the ad (new tab)" });
  await expect(ads).toHaveAttribute("href", "https://unreadable.example.com/jobs/1");
  await expect(link).toHaveValue("");
  await expect(text).toBeHidden();

  // A LinkedIn job is opened, and kept without what the link says about the user.
  await link.fill("https://www.linkedin.com/jobs/view/4413558508/?trackingId=abc&refId=d");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(ads).toHaveCount(2);
  await expect(ads.first()).toHaveAttribute(
    "href",
    "https://www.linkedin.com/jobs/view/4413558508",
  );
  await expect(link).toHaveValue("");
});

test("records where an application stands", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const status = page.getByLabel("Application: Digital Marketing Manager");
  await expect(status).toHaveValue("saved");
  await expect(page.getByText(/^since /)).toBeHidden();

  await status.selectOption("Applied");
  await expect(page.getByText(/^since [^·]*\d{4}$/)).toBeVisible();
  await status.selectOption("Interview");
  await expect(page.getByText(/^since .+ · applied .+$/)).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.reload();
  await expect(status).toHaveValue("interview");
});
