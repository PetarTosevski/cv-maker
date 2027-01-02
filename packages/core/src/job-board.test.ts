import type { FoundJob } from "@cv/protocol";
import { expect, it } from "vitest";
import { ScriptedJobBoard } from "./fakes/index.ts";
import { joinFound } from "./job-board.ts";
import { describeJobBoardContract } from "./testing/index.ts";

describeJobBoardContract("scripted", () => new ScriptedJobBoard());

const job = (id: string, source: FoundJob["source"], employer: string | null): FoundJob => ({
  id,
  source,
  employer,
  title: "Cook",
  place: "",
  extract: "",
  link: "https://example.com/",
  postedOn: null,
  closesOn: null,
  salary: null,
});
const found = (total: number | null, ...jobs: FoundJob[]) => ({ total, more: false, jobs });

it("shows a job that two services have once, and two openings of one service twice", () => {
  const { jobs } = joinFound([
    found(3, job("1", "adzuna", "Mill"), job("2", "adzuna", "Mill"), job("3", "adzuna", null)),
    found(2, job("4", "jooble", "MILL"), job("5", "jooble", null)),
  ]);
  expect(jobs.map(({ id }) => id)).toEqual(["1", "2", "3", "5"]);
});

it("doesn't claim a total when one service gives none", () => {
  expect(joinFound([found(3), found(2)]).total).toBe(5);
  expect(joinFound([found(3), found(null)]).total).toBeNull();
});
