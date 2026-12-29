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

it("never opens LinkedIn, whose terms forbid it", () => {
  expect(refused("https://www.linkedin.com/jobs/view/4413558508")).toBe("LINK_NOT_ALLOWED");
  expect(refused("https://lnkd.in/abc")).toBe("LINK_NOT_ALLOWED");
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
