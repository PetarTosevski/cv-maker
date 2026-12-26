import { isCvError } from "@cv/core";
import { describeJobBoardContract } from "@cv/core/testing";
import { expect, it } from "vitest";
import { AdzunaJobBoard } from "./adzuna-job-board.ts";

const ad = {
  id: "5989808025",
  title: "<strong>Cook</strong> - Leeds",
  description: "We need a <strong>cook</strong>  for our kitchen…",
  created: "2026-12-04T16:55:28Z",
  redirect_url: "https://www.adzuna.co.uk/jobs/land/ad/5989808025?se=x",
  company: { display_name: "The Old Mill" },
  location: { display_name: "Leeds, West Yorkshire", area: ["UK"] },
  salary_min: 24_959.94,
  salary_max: 26_000,
  salary_is_predicted: "1",
};

function board(answer: unknown, status = 200) {
  const asked: URL[] = [];
  const send = (address: string | URL | Request) => {
    asked.push(new URL(address as string));
    return Promise.resolve(Response.json(answer, { status }));
  };
  return { board: new AdzunaJobBoard({ id: "id", key: "secret-key" }, send), asked };
}
const search = { what: "cook & baker", place: { country: "GB", where: "Leeds" }, page: 2 } as const;

describeJobBoardContract("Adzuna", () => board({ count: 40, results: [ad] }).board);

it("asks for the right country, place and page", async () => {
  const { board: adzuna, asked } = board({ count: 0, results: [] });
  await adzuna.search(search);
  expect(asked[0]?.pathname).toBe("/v1/api/jobs/gb/search/2");
  expect(asked[0]?.searchParams.get("what")).toBe("cook & baker");
  expect(asked[0]?.searchParams.get("where")).toBe("Leeds");
});

it("shows a salary only when the employer states it", async () => {
  const stated = { ...ad, id: "2", salary_is_predicted: "0" };
  const { jobs } = await board({ count: 2, results: [ad, stated] }).board.search(search);
  expect(jobs[0]).toMatchObject({
    title: "Cook - Leeds",
    extract: "We need a cook for our kitchen…",
    salary: null,
  });
  expect(jobs[1]?.salary).toEqual({ min: 24_960, max: 26_000, currency: "GBP" });
});

it("refuses a link that isn't Adzuna's", async () => {
  const odd = { ...ad, redirect_url: "https://adzuna.evil.example/x" };
  const results = [{ ...odd, redirect_url: "javascript:alert(1)" }];
  await expect(board({ count: 1, results }).board.search(search)).rejects.toSatisfy((e) =>
    isCvError(e, "JOB_SEARCH_FAILED"),
  );
});

it.each([
  [429, "JOB_SEARCH_BUSY"],
  [401, "JOB_SEARCH_FAILED"],
  [500, "JOB_SEARCH_FAILED"],
] as const)("reports status %i as %s, never with the key", async (status, code) => {
  const error: unknown = await board({}, status)
    .board.search(search)
    .catch((e: unknown) => e);
  expect(isCvError(error, code)).toBe(true);
  expect(JSON.stringify([String(error), (error as Error).cause])).not.toContain("secret-key");
});

it("hides the key when the connection fails", async () => {
  const send = () => Promise.reject(new Error("fetch failed: ...app_key=secret-key"));
  const error: unknown = await new AdzunaJobBoard({ id: "id", key: "secret-key" }, send)
    .search(search)
    .catch((e: unknown) => e);
  expect(isCvError(error, "JOB_SEARCH_FAILED")).toBe(true);
  expect((error as Error).cause).toBeUndefined();
});
