import { expect, it } from "vitest";
import { readJobEdit, readJobLink, readNewJobs } from "./read-form";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

it("reads one job per line", () => {
  expect(readNewJobs("title", form({ titles: "Shop manager\n\n- Buyer " }))).toEqual({
    ok: true,
    value: [
      { kind: "title", title: "Shop manager" },
      { kind: "title", title: "Buyer" },
    ],
  });
});

it("explains empty, too many and too long", () => {
  expect(readNewJobs("title", form({ titles: " " }))).toMatchObject({
    problems: { titles: "REQUIRED" },
  });
  expect(readNewJobs("title", form({ titles: "x\n".repeat(11) }))).toMatchObject({
    problems: { titles: "TOO_MANY_TITLES" },
  });
  expect(readNewJobs("posting", form({ posting: "x".repeat(20_001) }))).toMatchObject({
    problems: { posting: "TOO_LONG" },
  });
});

it("reads corrections, leaving out an empty employer", () => {
  const values = { title: "Buyer", employer: " ", must: "• Negotiation\nEnglish", nice: "" };
  expect(readJobEdit(form(values))).toEqual({
    ok: true,
    value: { title: "Buyer", must: ["Negotiation", "English"], nice: [], duty: [], trait: [] },
  });
  expect(readJobEdit(form({ ...values, title: "" }))).toMatchObject({
    problems: { title: "REQUIRED" },
  });
});

it("reads a link to a posting, or says what is wrong with it", () => {
  expect(readJobLink(form({ link: " https://jobs.example.com/12 " }))).toEqual({
    ok: true,
    value: "https://jobs.example.com/12",
  });
  expect(readJobLink(form({ link: " " }))).toEqual({ ok: false, problems: { link: "REQUIRED" } });
  expect(readJobLink(form({ link: "jobs.example.com" }))).toEqual({
    ok: false,
    problems: { link: "LINK_INVALID" },
  });
});
