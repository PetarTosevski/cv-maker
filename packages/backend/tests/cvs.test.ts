/** The rules around a tailored CV. Deciding and wording are tested in core. */
import { checkTargetReading, checkWording, claimsOf, missingWriting, planCv } from "@cv/core";
import {
  samplePosting,
  samplePostingReading,
  ScriptedClaimReviewer,
  ScriptedCvMatcher,
  ScriptedCvWriter,
  SequentialIds,
} from "@cv/core/fakes";
import type { EntryDraft } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled maker stays scheduled; each test runs the scripted one itself.
beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-12-25") }));
afterEach(() => void vi.useRealTimers());

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const job = (title: string, start: string, end: string | null, statements: string[]) =>
  ({
    details: {
      kind: "job",
      title,
      employer: "Vardar Foods",
      start,
      ...(end === null ? { current: true } : { end }),
    },
    statements,
  }) satisfies EntryDraft;

type User = Awaited<ReturnType<typeof signedInAs>>["as"];

async function withTarget(t: TestBackend, as: User): Promise<Id<"targets">> {
  await as.mutation(api.targets.add, {
    requestId: "r1",
    country: "GB",
    cvLanguage: "en",
    inputs: [{ kind: "posting", text: samplePosting }],
  });
  const { id } = (await as.query(api.targets.list, {}))[0]!;
  const input = { kind: "posting", text: samplePosting } as const;
  const brief = checkTargetReading(samplePostingReading, input, new SequentialIds());
  const result = { kind: "ready" as const, brief };
  await t.mutation(internal.targets.finish, { id, attempt: 1, result });
  return id;
}

/** Does what makeCv.run does, with the scripted AI. */
async function work(t: TestBackend, as: User, targetId: Id<"targets">) {
  const { id } = (await as.query(api.cvs.get, { targetId }))!;
  const attempt = await t.run(async (ctx) => (await ctx.db.get("tailoredCvs", id))!.attempt);
  const { row } = (await t.query(internal.cvs.toMake, { id, attempt }))!;
  const { snapshot, brief, cvLanguage: language, wording, overrides, country, madeOn: now } = row;
  const matches =
    row.matches ?? (await new ScriptedCvMatcher().match(snapshot.entries, brief.requirements));
  const { entries } = snapshot;
  const plan = planCv({
    entries,
    requirements: brief.requirements,
    matches,
    overrides,
    country,
    layout: row.layout ?? "classic",
    now,
  });
  const task = missingWriting({
    plan,
    snapshot,
    brief,
    language,
    wording,
    style: row.style ?? "auto",
  });
  const draft = task && (await new ScriptedCvWriter().write(task));
  const added =
    task &&
    draft &&
    checkWording(draft, task, await new ScriptedClaimReviewer().review(claimsOf(draft, task)));
  const result = { kind: "ready" as const, matches, added };
  await t.mutation(internal.cvs.finish, { id, attempt, result });
}

async function readyCv(t: TestBackend) {
  const { as } = await signedInAs(t);
  const drafts = [
    job("Marketer", "2021-01", null, ["Ran digital marketing", "Planned campaigns on Google"]),
    job("Dog walker", "2022-01", "2022-12", ["Planned walks"]),
  ];
  for (const [n, draft] of drafts.entries()) {
    await as.mutation(api.profile.addEntry, { requestId: `e${n}`, draft });
  }
  const targetId = await withTarget(t, as);
  await as.mutation(api.cvs.make, { targetId });
  await work(t, as, targetId);
  const read = async () => (await as.query(api.cvs.get, { targetId }))!;
  return { as, targetId, read };
}

it("makes a CV that explains itself and leaves the profile alone", async () => {
  const { as, read } = await readyCv(makeTest());
  const { cv, state, outdated, snapshot } = await read();
  expect(state).toEqual({ kind: "ready" });
  expect(outdated).toBe(false);
  expect(cv?.document.sections[0]?.items.map(({ title }) => title)).toEqual(["Marketer"]);
  const walker = snapshot.entries.find(
    ({ entry }) => entry.statements[0]?.text === "Planned walks",
  );
  expect(cv?.plan.items.find(({ entryId }) => entryId === walker?.id)).toMatchObject({
    decision: "drop",
    reason: { kind: "NO_MATCH" },
  });
  expect((await as.query(api.profile.get, {})).entries).toHaveLength(2);
});

it("the user can settle a doubtful wording in three ways", async () => {
  const { as, read } = await readyCv(makeTest());
  const { id, cv } = await read();
  const doubtful = cv!.wording.statements.find(({ worded }) => worded.status === "check")!;
  expect(doubtful.worded).toEqual({
    text: "Led campaigns on Google",
    status: "check",
    added: "Led",
  });
  const part = { kind: "statement" as const, id: doubtful.id };
  const now = async () =>
    (await read()).cv!.wording.statements.find((item) => item.id === doubtful.id)!.worded;

  await as.mutation(api.cvs.reword, { id, part, change: { kind: "confirm" } });
  expect(await now()).toEqual({ text: "Led campaigns on Google", status: "confirmed" });
  await as.mutation(api.cvs.reword, { id, part, change: { kind: "own", text: " Ran ads " } });
  expect(await now()).toEqual({ text: "Ran ads", status: "own" });
  await as.mutation(api.cvs.reword, { id, part, change: { kind: "original" } });
  expect(await now()).toEqual({ text: "Planned campaigns on Google", status: "original" });
});

it("brings back a dropped job, wording only that, and can leave it out again at once", async () => {
  const t = makeTest();
  const { as, targetId, read } = await readyCv(t);
  const { id, cv } = await read();
  const dropped = cv!.plan.items.find(({ decision }) => decision === "drop")!;
  await as.mutation(api.cvs.decide, { id, entryId: dropped.entryId, decision: "keep" });
  expect((await read()).state.kind).toBe("working");
  await work(t, as, targetId);
  const titles = async () =>
    (await read()).cv!.document.sections[0]!.items.map(({ title }) => title);
  expect(await titles()).toEqual(["Marketer", "Dog walker"]);

  await as.mutation(api.cvs.decide, { id, entryId: dropped.entryId, decision: null });
  expect((await read()).state.kind).toBe("ready");
  expect(await titles()).toEqual(["Marketer"]);
});

it("another style writes the lines again, except the ones the user settled", async () => {
  const t = makeTest();
  const { as, targetId, read } = await readyCv(t);
  const { id, cv } = await read();
  const [first] = cv!.wording.statements;
  await as.mutation(api.cvs.reword, {
    id,
    part: { kind: "statement", id: first!.id },
    change: { kind: "own", text: "My line" },
  });
  await as.mutation(api.cvs.setStyle, { id, style: "xyz" });
  expect((await read()).state.kind).toBe("working");
  await work(t, as, targetId);
  const after = await read();
  expect(after.style).toBe("xyz");
  const texts = after.cv!.wording.statements.map(({ worded }) => worded.text);
  expect(texts).toHaveLength(cv!.wording.statements.length);
  expect(texts).toContain("My line");
});

it("an academic CV shows everything, wording only what is new", async () => {
  const t = makeTest();
  const { as, targetId, read } = await readyCv(t);
  const { id } = await read();
  await as.mutation(api.cvs.setLayout, { id, layout: "academic" });
  expect((await read()).state.kind).toBe("working");
  await work(t, as, targetId);
  const { cv, layout } = await read();
  expect(layout).toBe("academic");
  expect(cv?.document.sections[0]?.items).toHaveLength(2);
  await as.mutation(api.cvs.setLayout, { id, layout: "europass" });
  expect((await read()).state.kind).toBe("ready");
  expect((await read()).cv?.document.contactAsList).toBe(true);
});

it("says when the profile has changed, and changes nothing by itself", async () => {
  const { as, read } = await readyCv(makeTest());
  const before = (await read()).cv;
  await as.mutation(api.profile.addEntry, {
    requestId: "new",
    draft: { details: { kind: "skill", name: "Canva" }, statements: [] },
  });
  const after = await read();
  expect(after.outdated).toBe(true);
  expect(after.cv).toEqual(before);
});

it("needs a profile and a job that has been read", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  const targetId = await withTarget(t, as);
  await expect(as.mutation(api.cvs.make, { targetId })).rejects.toSatisfy(
    refusedWith("PROFILE_EMPTY"),
  );
});

it("nobody can see or change another user's CV, and it goes with its job", async () => {
  const t = makeTest();
  const { as: ana, targetId, read } = await readyCv(t);
  const { id } = await read();
  const { as: bo } = await signedInAs(t);
  expect(await bo.query(api.cvs.get, { targetId })).toBeNull();
  expect(await ana.query(api.cvs.states, {})).toEqual([
    { targetId, state: { kind: "ready" }, unsettled: 1 },
  ]);
  expect(await bo.query(api.cvs.states, {})).toEqual([]);
  await expect(bo.mutation(api.cvs.make, { targetId })).rejects.toSatisfy(
    refusedWith("TARGET_NOT_FOUND"),
  );
  const notFound = refusedWith("TAILORED_NOT_FOUND");
  await expect(
    bo.mutation(api.cvs.decide, { id, entryId: "x", decision: "drop" }),
  ).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.cvs.setLayout, { id, layout: "hybrid" })).rejects.toSatisfy(
    notFound,
  );
  await expect(
    bo.mutation(api.cvs.reword, {
      id,
      part: { kind: "summary" },
      change: { kind: "own", text: "Hacked" },
    }),
  ).rejects.toSatisfy(notFound);
  await ana.mutation(api.targets.remove, { id: targetId });
  expect(await ana.query(api.cvs.states, {})).toEqual([]);
});
