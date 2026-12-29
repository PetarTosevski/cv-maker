import { expect, it } from "vitest";
import { isCvError } from "./errors.ts";
import { postingAddress, postingFromPage } from "./posting-link.ts";

const refused = (link: string) => {
  try {
    postingAddress(link);
  } catch (error) {
    return isCvError(error) ? error.code : "other";
  }
  return "allowed";
};

it("opens pages on the public web", () => {
  expect(postingAddress(" https://jobs.example.com/roles/12?ref=a ")).toBe(
    "https://jobs.example.com/roles/12?ref=a",
  );
});

it("opens the page of one LinkedIn job, without what the link says about the user", () => {
  const job = "https://www.linkedin.com/jobs/view/4413558508";
  expect(postingAddress(job)).toBe(job);
  expect(postingAddress(`${job}/?alternateChannel=search&trackingId=abc&refId=d#top`)).toBe(job);
  expect(postingAddress("https://mk.linkedin.com/jobs/view/cook-at-bistro-4413558508?x=1")).toBe(
    "https://mk.linkedin.com/jobs/view/cook-at-bistro-4413558508",
  );
  expect(
    postingAddress("https://www.linkedin.com/jobs/search/?keywords=cook&currentJobId=4413558508"),
  ).toBe(job);
  expect(
    postingAddress("https://www.linkedin.com/jobs/collections/?currentJobId=4413558508&a=b"),
  ).toBe(job);
});

it.each([
  "https://www.linkedin.com/jobs/search/?keywords=cook",
  "https://www.linkedin.com/in/someone",
  "https://www.linkedin.com/company/bistro/jobs",
  "https://www.linkedin.com/jobs/view/cook",
  "https://www.linkedin.com/feed/?currentJobId=4413558508",
  "https://www.linkedin.com/authwall?sessionRedirect=x",
  "https://lnkd.in/abc",
])("never opens another LinkedIn page: %s", (link) => {
  expect(refused(link)).toBe("LINK_NOT_ALLOWED");
});

it("does not take another site for LinkedIn", () => {
  expect(refused("https://notlinkedin.com/jobs")).toBe("allowed");
});

it.each([
  "jobs.example.com",
  "http://jobs.example.com/1",
  "ftp://jobs.example.com/1",
  "https://localhost/admin",
  "https://127.0.0.1/",
  "https://[::1]/",
  "https://10.0.0.8/",
  "https://jobs.example.com:8443/",
  "https://someone@jobs.example.com/",
  "https://jobs.example.com\\@www.linkedin.com/",
  "https://jobs.example.com/a b",
  "not a link",
])("refuses %s", (link) => {
  expect(refused(link)).toBe("LINK_INVALID");
});

it("takes a page with too little or too much text for no posting", () => {
  const code = (text: string) => {
    try {
      return postingFromPage(text);
    } catch (error) {
      return isCvError(error) && error.code;
    }
  };
  expect(code("Enable JavaScript to see this page.")).toBe("LINK_NOT_READABLE");
  expect(code("word ".repeat(5_000))).toBe("LINK_NOT_READABLE");
  expect(code(`  ${"Cook wanted. ".repeat(20)} `)).toBe("Cook wanted. ".repeat(20).trim());
});
