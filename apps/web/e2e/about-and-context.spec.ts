import AxeBuilder from "@axe-core/playwright";
import { samplePosting } from "@cv/core/fakes";
import { expect, test } from "@playwright/test";
import { chooseInMenu, openPart } from "./menu";
import { signInAsNewUser } from "./sign-in";

// Accounts at example.com get scripted answers, so these tests never call the AI.
test("keeps what surrounds the work apart from it, and shows it the right way in a CV", async ({
  page,
}) => {
  test.slow();
  await signInAsNewUser(page);

  await page.getByRole("button", { name: "Add: Contact details" }).click();
  await page.getByLabel("Full name").fill("Ana Petrova");
  await page.getByLabel("Link (optional)", { exact: true }).fill("https://www.linkedin.com/in/ana");
  await page.getByLabel("Second link (optional)").fill("https://github.com/ana/");
  await page.getByRole("button", { name: "Save" }).click();
  const contact = page.getByRole("region", { name: "Contact details" });
  await expect(contact.getByText("https://github.com/ana/")).toBeVisible();

  await page.getByRole("button", { name: "Add: About you" }).click();
  await page
    .getByLabel("What you say about yourself")
    .fill("Marketer who likes numbers.\nComfortable when things change.");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByRole("button", { name: "Save" }).click();
  const about = page.getByRole("region", { name: "About you" });
  await expect(about.getByText("Comfortable when things change.")).toBeVisible();

  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Job title").fill("Marketing Specialist");
  await page.getByLabel("I still do this").check();
  await page
    .getByLabel("About the employer, client or project (optional)")
    .fill("Client: a family company that makes ajvar.");
  await page.getByLabel("Tools used (optional)").fill("Canva, Looker");
  await page.getByLabel("What you did and achieved").fill("Reported in Google Analytics");
  await page.getByRole("button", { name: "Save" }).click();
  const work = page.getByRole("region", { name: "Work experience" });
  await expect(work.getByText("Client: a family company that makes ajvar.")).toBeVisible();
  await expect(work.getByText("Tools used: Canva, Looker")).toBeVisible();
  await expect(work.getByText("Reported in Google Analytics")).toBeVisible();

  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByRole("heading", { name: "Marketing Specialist" })).toBeVisible();
  // One line about the client, as text and not as an achievement.
  await expect(cv.getByText("Client: a family company that makes ajvar.")).toBeVisible();
  await expect(cv.getByRole("listitem")).toHaveText(["Reported in Google Analytics"]);
  await expect(cv.getByText("linkedin.com/in/ana | github.com/ana")).toBeVisible();
  // Neither the tools nor what the user says about themselves is printed.
  await expect(cv.getByText("Looker")).toBeHidden();
  await expect(cv.getByText("Marketer who likes numbers.")).toBeHidden();
});

test("asks about a doubtful line on the employer, and lets the user remove, write and change it", async ({
  page,
}) => {
  test.slow();
  await signInAsNewUser(page);
  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Job title").fill("Marketing Specialist");
  await page.getByLabel("I still do this").check();
  await page
    .getByLabel("About the employer, client or project (optional)")
    .fill("A small family company that makes ajvar.");
  await page.getByLabel("What you did and achieved").fill("Reported in Google Analytics");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("region", { name: "Work experience" })).toContainText(
    "Reported in Google Analytics",
  );
  await page.goto("/en/jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();

  // The scripted writer made the company "leading", which the profile doesn't say.
  const cv = page.getByRole("region", { name: "Your CV" });
  await expect(cv.getByText("A leading family company that makes ajvar.")).toBeVisible();
  const doubts = page.getByRole("region", { name: "Please check these" });
  await expect(doubts.getByRole("heading", { name: "Is “leading” true?" })).toBeVisible();
  await expect(
    doubts.getByText("You wrote: “A small family company that makes ajvar.”"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeDisabled();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await doubts.getByRole("button", { name: /^Remove/ }).click();
  await expect(doubts).toBeHidden();
  await expect(cv.getByText(/family company/)).toBeHidden();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeEnabled();

  // The reasons say that the line is missing, and take a new one.
  await openPart(page, "Reasons");
  const why = page.getByRole("region", { name: "What's in it and why" });
  await why.getByRole("button", { name: /wording.*Marketing Specialist/ }).click();
  await expect(
    why.getByText("This CV has no line saying who the employer or client is."),
  ).toBeVisible();
  await why.getByRole("button", { name: "Write a line about Marketing Specialist" }).click();
  await why.getByLabel("Line").fill("Makes ajvar for shops.");
  await why.getByRole("button", { name: "Save" }).click();
  await expect(cv.getByText("Makes ajvar for shops.")).toBeVisible();
  await expect(why.getByText(/This CV has no line/)).toBeHidden();

  await why.getByRole("button", { name: "Edit: Makes ajvar for shops." }).click();
  await why.getByLabel("Line").fill("Family company that makes ajvar.");
  await why.getByRole("button", { name: "Save" }).click();
  await expect(cv.getByText("Family company that makes ajvar.")).toBeVisible();
  await why.getByRole("button", { name: "Remove: Family company that makes ajvar." }).click();
  await expect(cv.getByText(/family company/i)).toBeHidden();
  await expect(why.getByText(/This CV has no line/)).toBeVisible();
});

test("keeps duties and personal qualities apart from what a job requires", async ({ page }) => {
  await signInAsNewUser(page);
  // A CV needs something to put in it.
  await page.getByRole("button", { name: "Add: Work experience" }).click();
  await page.getByLabel("Job title").fill("Marketing Specialist");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("region", { name: "Work experience" })).toContainText(
    "Marketing Specialist",
  );
  await chooseInMenu(page, "Jobs");
  await page.getByRole("textbox", { name: "Job posting" }).fill(samplePosting);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Lipa Tea Company")).toBeVisible();
  // A posting that names none has no such groups.
  await expect(page.getByRole("heading", { name: "What you would do" })).toBeHidden();

  await page.getByRole("button", { name: "Edit Digital Marketing Manager" }).click();
  await page.getByLabel("What you would do").fill("Lead training sessions");
  await page.getByLabel("Personal qualities").fill("Low ego");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "What you would do" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Personal qualities" })).toBeVisible();
  await expect(page.getByText("A CV can't prove these")).toBeVisible();

  await page.getByRole("link", { name: "Make CV for Digital Marketing Manager" }).click();
  await page.getByRole("button", { name: "Make CV" }).click();
  await expect(page.getByRole("region", { name: "Your CV" })).toBeVisible({ timeout: 20_000 });
  await openPart(page, "The job");
  const asks = page.getByRole("region", { name: "What the job asks for" });
  // A duty nothing shows is reported; a quality is never looked for.
  await expect(asks.getByText("Lead training sessions")).toBeVisible();
  await expect(asks.getByText("Low ego")).toBeHidden();
});

test("the new parts have their Macedonian names", async ({ page }) => {
  await signInAsNewUser(page);
  await page.goto("/mk/profile");
  await page.getByRole("button", { name: "Додај: За вас" }).click();
  await expect(page.getByLabel("Што велите за себе")).toBeVisible();
  await page.getByRole("button", { name: "Откажи" }).click();
  await page.getByRole("button", { name: "Додај: Работно искуство" }).click();
  await expect(page.getByLabel("Користени алатки (незадолжително)")).toBeVisible();
  await expect(
    page.getByLabel("За работодавачот, клиентот или проектот (незадолжително)"),
  ).toBeVisible();
});
