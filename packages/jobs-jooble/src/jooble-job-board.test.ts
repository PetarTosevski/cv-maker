import { isCvError } from "@cv/core";
import { describeJobBoardContract } from "@cv/core/testing";
import { expect, it } from "vitest";
import { JoobleJobBoard } from "./jooble-job-board.ts";

const ad = {
  title: "<b>Cook</b>",
  company: "The Old Mill",
  location: "Leeds",
  snippet: "We need a&nbsp;<b>cook</b>  for our kitchen...",
  salary: "12 £",
  link: "https://uk.jooble.org/jdp/123?ckey=cook",
  updated: "2026-12-20T00:00:00.0000000",
};

function board(answer: unknown, status = 200) {
  const asked: { address: string; body: unknown }[] = [];
  const send = (address: string | URL | Request, init?: RequestInit) => {
    asked.push({ address: address as string, body: JSON.parse(init?.body as string) });
    return Promise.resolve(Response.json(answer, { status }));
  };
  return { board: new JoobleJobBoard("secret-key", send), asked };
}
const search = { what: "cook", place: { country: "GB", where: "Leeds" }, page: 2 } as const;

describeJobBoardContract("Jooble", () => board({ totalCount: 40, jobs: [ad] }).board);

it("asks the country's own site for the right place and page", async () => {
  const { board: jooble, asked } = board({ totalCount: 0, jobs: [] });
  await jooble.search(search);
  expect(asked[0]?.address).toBe("https://uk.jooble.org/api/secret-key");
  expect(asked[0]?.body).toMatchObject({ keywords: "cook", location: "Leeds", page: "2" });
});

it("shows the text without marks, and no salary or date it can't be sure of", async () => {
  const { jobs, more } = await board({ totalCount: 40, jobs: [ad] }).board.search(search);
  expect(more).toBe(true);
  expect(jobs[0]).toMatchObject({
    id: "jooble:https://uk.jooble.org/jdp/123",
    title: "Cook",
    extract: "We need a cook for our kitchen...",
    postedOn: null,
    salary: null,
  });
});

it("refuses a link that isn't Jooble's", async () => {
  const jobs = [{ ...ad, link: "https://jooble.org.evil.example/x" }];
  await expect(board({ totalCount: 1, jobs }).board.search(search)).rejects.toSatisfy((e) =>
    isCvError(e, "JOB_SEARCH_FAILED"),
  );
});

it.each([
  [429, "JOB_SEARCH_USED_UP"],
  [403, "JOB_SEARCH_FAILED"],
] as const)("reports status %i as %s, never with the key", async (status, code) => {
  const error: unknown = await board({}, status)
    .board.search(search)
    .catch((e: unknown) => e);
  expect(isCvError(error, code)).toBe(true);
  expect(JSON.stringify([String(error), (error as Error).cause])).not.toContain("secret-key");
});

it("hides the key when the connection fails", async () => {
  const send = () => Promise.reject(new Error("fetch failed: /api/secret-key"));
  const error: unknown = await new JoobleJobBoard("secret-key", send)
    .search(search)
    .catch((e: unknown) => e);
  expect(isCvError(error, "JOB_SEARCH_FAILED")).toBe(true);
  expect((error as Error).cause).toBeUndefined();
});
