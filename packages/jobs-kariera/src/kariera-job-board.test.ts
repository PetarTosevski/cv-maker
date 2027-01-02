import { isCvError } from "@cv/core";
import { describeJobBoardContract } from "@cv/core/testing";
import { expect, it } from "vitest";
import { KarieraJobBoard } from "./kariera-job-board.ts";

const card = (id: number | string, state = "<span>Активен до 13.01.2027</span>") => `
  <article class='v2-search-result'><a class='v2-search-company' href='/company/x'>Мелница</a>
    <h2><a class='v2-search-job-link' href='/job/id${id}/gotvach'>Готвач &amp; пекар ${id}</a></h2>
    <div class='v2-search-meta'><span><i></i> Скопје</span>${state}</div></article>`;
const ended = (id: string) => card(id, "<span class='v2-search-ended'>Огласот е завршен</span>");
const page = (cards: string[], more = false) =>
  `<input id="v2SearchText">${cards.join("")}${more ? "<a id='v2SearchLoadMore'></a>" : ""}`;

/** Answers with one page after another. */
function board(pages: string[], status = 200) {
  const asked: URL[] = [];
  const send = (address: string | URL | Request) => {
    asked.push(new URL(address as string));
    return Promise.resolve(new Response(pages[asked.length - 1] ?? page([]), { status }));
  };
  return { board: new KarieraJobBoard(send), asked };
}
const search = { what: "готвач", place: { country: "MK" }, page: 1 } as const;
const many = (from: number, count: number) =>
  Array.from({ length: count }, (_, n) => card(from + n));

describeJobBoardContract("kariera.mk", () => board([page(many(1, 12))]).board, {
  country: "MK",
  where: "Скопје",
});

it("reads a job from its card", async () => {
  const { jobs } = await board([page([card(1)])]).board.search(search);
  expect(jobs[0]).toMatchObject({
    title: "Готвач & пекар 1",
    employer: "Мелница",
    place: "Скопје",
    link: "https://kariera.mk/job/id1/gotvach",
    closesOn: "2027-01-13",
  });
});

it("leaves out ended jobs and reads on for open ones after them", async () => {
  const { board: kariera, asked } = board([
    page([card(1), ended("old")], true),
    page([card(2), ended("older")]),
  ]);
  const found = await kariera.search(search);
  expect(found).toMatchObject({ total: 2, more: false });
  expect(found.jobs.map(({ id }) => id)).toEqual(["kariera:id1", "kariera:id2"]);
  expect(asked[1]?.searchParams.get("page")).toBe("2");
});

it("shows the second ten, reading no more than it needs", async () => {
  const { board: kariera, asked } = board([page(many(1, 50), true)]);
  const found = await kariera.search({ ...search, page: 2 });
  expect(found).toMatchObject({ total: null, more: true });
  expect(found.jobs[0]?.id).toBe("kariera:id11");
  expect(asked).toHaveLength(1);
});

it("stops after four pages", async () => {
  const { board: kariera, asked } = board(Array<string>(9).fill(page([ended("old")], true)));
  await kariera.search(search);
  expect(asked).toHaveLength(4);
});

it.each(["Штип", "Štip", "Shtip", "stip, Macedonia"])("knows the town %s", async (where) => {
  const { board: kariera, asked } = board([page([])]);
  await kariera.search({ ...search, place: { country: "MK", where } });
  expect(asked[0]?.searchParams.get("city")).toBe("66");
});

it("finds nothing in a town the site doesn't have, rather than jobs from everywhere", async () => {
  const { board: kariera, asked } = board([page(many(1, 3))]);
  const found = await kariera.search({ ...search, place: { country: "MK", where: "Leeds" } });
  expect(found.jobs).toEqual([]);
  expect(asked).toEqual([]);
});

it.each([
  ["another page", "<html></html>"],
  ["cards it can't read", page(["<article class='v2-search-result'></article>"])],
])("fails on %s instead of saying there are no jobs", async (_, html) => {
  await expect(board([html]).board.search(search)).rejects.toSatisfy((e) =>
    isCvError(e, "JOB_SEARCH_FAILED"),
  );
});

it("says when the site is busy", async () => {
  await expect(board([""], 429).board.search(search)).rejects.toSatisfy((e) =>
    isCvError(e, "JOB_SEARCH_BUSY"),
  );
});
