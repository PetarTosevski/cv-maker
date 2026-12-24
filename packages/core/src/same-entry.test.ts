import type { EntryDetails } from "@cv/protocol";
import { expect, it } from "vitest";
import { isSameEntry } from "./index.ts";

const job = (title: string, start?: string): EntryDetails => ({
  kind: "job",
  title,
  employer: "Acme",
  ...(start === undefined ? {} : { start }),
});

it("ignores spelling details, but not another period at the same employer", () => {
  expect(isSameEntry(job("Shop assistant", "2017"), job("Shop Assistant ", "2017-03"))).toBe(true);
  expect(isSameEntry(job("Developer", "2017"), job("Developer", "2021"))).toBe(false);
});

it("does not mix up kinds", () => {
  const name = "Canva";
  expect(isSameEntry({ kind: "skill", name }, { kind: "project", name })).toBe(false);
});
