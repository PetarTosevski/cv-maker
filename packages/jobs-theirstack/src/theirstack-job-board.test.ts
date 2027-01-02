import { isCvError } from "@cv/core";
import { describeJobBoardContract } from "@cv/core/testing";
import { expect, it } from "vitest";
import { TheirStackJobBoard } from "./theirstack-job-board.ts";

const ad = {
  id: 7,
  job_title: "Cook",
  url: "https://jobs.example.com/7",
  final_url: "https://oldmill.example.com/careers/7",
  date_posted: "2026-12-20",
  description: "## About us\nWe need a **cook**.",
  short_location: "Skopje",
  company_object: { name: "The Old Mill" },
};

function board(answer: unknown, status = 200) {
  const asked: Record<string, unknown>[] = [];
  const send = (_: string | URL | Request, init?: RequestInit) => {
    asked.push(JSON.parse(init?.body as string) as Record<string, unknown>);
    return Promise.resolve(Response.json(answer, { status }));
  };
  return { board: new TheirStackJobBoard("secret-key", send), asked };
}
const answer = (...data: unknown[]) => ({ metadata: { total_results: data.length }, data });
const search = {
  what: "cook",
  place: { country: "MK", where: "Skopje (Centar)" },
  page: 1,
} as const;

describeJobBoardContract("TheirStack", () => board(answer(ad)).board);

it("asks for ten jobs in the right place, which is what a search may cost", async () => {
  const { board: theirstack, asked } = board(answer());
  await theirstack.search(search);
  expect(asked[0]).toMatchObject({
    job_title_or: ["cook"],
    job_country_code_or: ["MK"],
    job_location_pattern_or: ["Skopje \\(Centar\\)"],
    limit: 10,
    page: 0,
  });
});

it("prefers the employer's own page and leaves out an ad with no safe link", async () => {
  const unsafe = { ...ad, id: 8, url: "javascript:alert(1)", final_url: null };
  const { jobs } = await board(answer(ad, unsafe)).board.search(search);
  expect(jobs).toHaveLength(1);
  expect(jobs[0]).toMatchObject({ link: ad.final_url, extract: "About us We need a cook." });
});

it("spends nothing on pages a free account can't see", async () => {
  const { board: theirstack, asked } = board(answer(ad));
  expect(await theirstack.search({ ...search, page: 6 })).toMatchObject({ more: false, jobs: [] });
  expect(asked).toEqual([]);
});

it.each([
  [402, "JOB_SEARCH_USED_UP"],
  [429, "JOB_SEARCH_BUSY"],
  [401, "JOB_SEARCH_FAILED"],
] as const)("reports status %i as %s", async (status, code) => {
  await expect(board({}, status).board.search(search)).rejects.toSatisfy((e) => isCvError(e, code));
});
