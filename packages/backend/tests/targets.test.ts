/** The rules around reading a position. Reading itself is tested in core and ai-claude. */
import { checkTargetReading } from "@cv/core";
import { samplePosting, samplePostingReading, SequentialIds } from "@cv/core/fakes";
import type { TargetInput } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled reader stays scheduled; each test finishes the reading itself.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const uk = { country: "GB", cvLanguage: "en" } as const;
const title = (text: string): TargetInput => ({ kind: "title", title: text });
const posting: TargetInput = { kind: "posting", text: samplePosting };

async function ready(t: TestBackend, id: Id<"targets">, attempt = 1) {
  const brief = checkTargetReading(samplePostingReading, posting, new SequentialIds());
  await t.mutation(internal.targets.finish, { id, attempt, result: { kind: "ready", brief } });
}

it("adds several positions at once, and a double click adds them once", async () => {
  const { as } = await signedInAs(makeTest());
  const args = { requestId: "r1", ...uk, inputs: [title("Shop manager"), title("Buyer")] };
  await Promise.all([as.mutation(api.targets.add, args), as.mutation(api.targets.add, args)]);
  const rows = await as.query(api.targets.list, {});
  expect(rows.map(({ label }) => label).sort()).toEqual(["Buyer", "Shop manager"]);
});

it("saves the user's corrections", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await as.query(api.targets.list, {}))[0]!;
  await ready(t, id);
  await as.mutation(api.targets.edit, {
    id,
    country: "MK",
    cvLanguage: "mk",
    edit: {
      title: "Marketing lead",
      must: ["Google Analytics", "Driving licence"],
      nice: [],
      duty: [],
      trait: [],
    },
  });
  const saved = (await as.query(api.targets.list, {}))[0]!;
  expect(saved).toMatchObject({ country: "MK", cvLanguage: "mk" });
  expect(saved.state).toMatchObject({
    brief: {
      title: "Marketing lead",
      requirements: [
        { text: "Google Analytics", basis: "posting" },
        { text: "Driving licence", basis: "user" },
      ],
    },
  });
});

it("can be tried again, and ignores the late answer of the first try", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await as.query(api.targets.list, {}))[0]!;
  const failed = { kind: "failed" as const, code: "TARGET_FAILED" };
  await t.mutation(internal.targets.finish, { id, attempt: 1, result: failed });
  await as.mutation(api.targets.retry, { id });
  await t.mutation(internal.targets.finish, { id, attempt: 1, result: failed });
  expect((await as.query(api.targets.list, {}))[0]?.state).toEqual({ kind: "reading" });
  await ready(t, id, 2);
  expect((await as.query(api.targets.list, {}))[0]?.state.kind).toBe("ready");
});

it("limits how many positions are read in a day", async () => {
  const { as } = await signedInAs(makeTest());
  const ten = Array.from({ length: 10 }, (_, n) => title(`Job ${n}`));
  for (let n = 0; n < 4; n++) {
    await as.mutation(api.targets.add, { requestId: `r${n}`, ...uk, inputs: ten });
  }
  await expect(
    as.mutation(api.targets.add, { requestId: "more", ...uk, inputs: [title("One more")] }),
  ).rejects.toSatisfy(refusedWith("TARGET_LIMIT"));
});

it("nobody can see, change or remove another user's position", async () => {
  const t = makeTest();
  const { as: ana } = await signedInAs(t);
  const { as: bo } = await signedInAs(t);
  await ana.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await ana.query(api.targets.list, {}))[0]!;
  await ready(t, id);
  expect(await bo.query(api.targets.list, {})).toEqual([]);
  const notFound = refusedWith("TARGET_NOT_FOUND");
  const edit = { title: "Hacked", must: [], nice: [], duty: [], trait: [] };
  await expect(bo.mutation(api.targets.edit, { id, ...uk, edit })).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.targets.retry, { id })).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.targets.remove, { id })).rejects.toSatisfy(notFound);
});

/** Stands in for the web: every page holds the sample posting, or nothing. */
function stubWeb(body = samplePosting) {
  const paragraphs = body.split("\n").map((line) => `<p>${line}</p>`);
  const page = `<html><body><main>${paragraphs.join("")}</main></body></html>`;
  const send = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(page, { headers: { "content-type": "text/html" } })),
  );
  vi.stubGlobal("fetch", send);
  return send;
}
const link = "https://jobs.example.com/roles/12";

it("adds the posting found behind a link, once", async () => {
  const send = stubWeb();
  const { as } = await signedInAs(makeTest());
  const args = { requestId: "r1", ...uk, link };
  await as.action(api.postingLink.add, args);
  await as.action(api.postingLink.add, args);
  const rows = await as.query(api.targets.list, {});
  expect(rows.map(({ label, link: from, state }) => [label, from, state.kind])).toEqual([
    ["Digital Marketing Manager", link, "reading"],
  ]);
  expect(send.mock.calls[0]?.[0]).toBe(link);
});

it("opens a LinkedIn job and keeps its link without the part about the user", async () => {
  const send = stubWeb();
  const { as } = await signedInAs(makeTest());
  const job = "https://www.linkedin.com/jobs/view/4413558508";
  await as.action(api.postingLink.add, {
    requestId: "r1",
    ...uk,
    link: `${job}/?trackingId=abc&refId=d`,
  });
  await as.mutation(api.targets.add, {
    requestId: "r2",
    ...uk,
    inputs: [{ kind: "posting", text: samplePosting }],
    link: `${job}?eBP=x`,
  });
  expect(send.mock.calls.map(([address]) => address)).toEqual([job]);
  const rows = await as.query(api.targets.list, {});
  expect(rows.map(({ link: from }) => from)).toEqual([job, job]);
});

it("never opens a LinkedIn page that is not one job, or an address inside a network", async () => {
  const send = stubWeb();
  const { as } = await signedInAs(makeTest());
  for (const [address, code] of [
    ["https://www.linkedin.com/jobs/search/?keywords=cook", "LINK_NOT_ALLOWED"],
    ["https://192.168.1.1/admin", "LINK_INVALID"],
    ["http://jobs.example.com/roles/12", "LINK_INVALID"],
  ] as const) {
    await expect(
      as.action(api.postingLink.add, { requestId: address, ...uk, link: address }),
    ).rejects.toSatisfy(refusedWith(code));
  }
  expect(send).not.toHaveBeenCalled();
  expect(await as.query(api.targets.list, {})).toEqual([]);
});

it("adds nothing when the page holds no posting", async () => {
  stubWeb("Enable JavaScript to continue.");
  const { as } = await signedInAs(makeTest());
  await expect(as.action(api.postingLink.add, { requestId: "r1", ...uk, link })).rejects.toSatisfy(
    refusedWith("LINK_NOT_READABLE"),
  );
  expect(await as.query(api.targets.list, {})).toEqual([]);
});

it("opens sixty links a day for one account", async () => {
  const send = stubWeb("Enable JavaScript to continue.");
  const { as } = await signedInAs(makeTest());
  const add = (n: number) => as.action(api.postingLink.add, { requestId: `r${n}`, ...uk, link });
  for (let n = 0; n < 60; n++) await add(n).catch(() => null);
  await expect(add(60)).rejects.toSatisfy(refusedWith("LINK_LIMIT"));
  expect(send).toHaveBeenCalledTimes(60);
});

it("records where an application stands, only for the owner of the job", async () => {
  vi.setSystemTime(new Date("2026-12-29T10:00:00Z"));
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [title("Buyer")] });
  const { id, application } = (await as.query(api.targets.list, {}))[0]!;
  expect(application).toBeNull();

  await as.mutation(api.targets.setStatus, { id, status: "applied" });
  vi.setSystemTime(new Date("2027-01-12T10:00:00Z"));
  await as.mutation(api.targets.setStatus, { id, status: "interview" });
  expect((await as.query(api.targets.list, {}))[0]?.application).toEqual({
    status: "interview",
    since: "2027-01-12",
    appliedOn: "2026-12-29",
  });
  expect((await as.query(api.account.exportProfile, {})).jobs[0]).toMatchObject({
    application: { status: "interview" },
  });

  const { as: someoneElse } = await signedInAs(t);
  await expect(
    someoneElse.mutation(api.targets.setStatus, { id, status: "rejected" }),
  ).rejects.toSatisfy(refusedWith("TARGET_NOT_FOUND"));
});
