import type { EntryDetails } from "@cv/protocol";
import { expect, it } from "vitest";
import { compareEntries } from "./index.ts";

const job = (title: string, period: object): EntryDetails => ({
  kind: "job",
  title,
  employer: "Acme",
  ...period,
});

it("puts the current job first and undated ones last", () => {
  const jobs = [
    job("undated", {}),
    job("old", { start: "2010", end: "2015-06" }),
    job("current", { start: "2012", current: true }),
    job("recent", { start: "2016", end: "2020" }),
  ];
  expect(jobs.sort(compareEntries).map((j) => j.kind === "job" && j.title)).toEqual([
    "current",
    "recent",
    "old",
    "undated",
  ]);
});

it("keeps skills in the order they were added", () => {
  expect(compareEntries({ kind: "skill", name: "A" }, { kind: "skill", name: "B" })).toBe(0);
});
