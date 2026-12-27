/** The rules around an interview about one line. What is asked and written is tested in core. */
import { checkTargetReading, nextStep, type InterviewStep } from "@cv/core";
import {
  samplePosting,
  samplePostingReading,
  ScriptedClaimReviewer,
  ScriptedLineInterviewer,
  ScriptedLineWriter,
  SequentialIds,
} from "@cv/core/fakes";
import type { EntryDraft, Wording } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled AI stays scheduled; each test runs the scripted one itself.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const draft: EntryDraft = {
  details: { kind: "job", title: "Tester", employer: "Acme" },
  statements: ["Handled nightly tests", "Wrote reports"],
};
const answersKept = [
  { kind: "typed" },
  { kind: "answer", question: "How many?", answer: "about 300" },
];

type User = Awaited<ReturnType<typeof signedInAs>>["as"];

async function withLine(t: TestBackend) {
  const { as, userId } = await signedInAs(t);
  await as.mutation(api.profile.addEntry, { requestId: "r1", draft });
  const { id: entryId, entry } = (await as.query(api.profile.get, {})).entries[0]!;
  const line = { entryId, statementId: entry.statements[0]!.id };
  return { as, userId, line, entry };
}

/** Does what runInterview.run does, with the scripted AI. */
async function work(t: TestBackend, userId: Id<"users">): Promise<InterviewStep> {
  const row = await t.run(
    async (ctx) =>
      (await ctx.db
        .query("lineInterviews")
        .withIndex("by_owner", (q) => q.eq("ownerId", userId))
        .unique())!,
  );
  const args = { id: row._id, attempt: row.attempt };
  const { entry, statementId, style, asked, ...about } = (await t.query(
    internal.interviews.toRun,
    args,
  ))!;
  const result = await nextStep(
    {
      interviewer: new ScriptedLineInterviewer(),
      writer: new ScriptedLineWriter(),
      reviewer: new ScriptedClaimReviewer(),
    },
    {
      details: entry.details,
      statement: entry.statements.find(({ id }) => id === statementId)!,
      others: [],
      style,
      asked: asked,
    },
    about,
    new SequentialIds(),
  );
  await t.mutation(internal.interviews.finish, { ...args, result });
  return result;
}

/** Answers the first question of each round and gets to the suggested line. */
async function interviewed(t: TestBackend, as: User, userId: Id<"users">) {
  const first = await work(t, userId);
  if (first.kind !== "asking") throw new Error(first.kind);
  await as.mutation(api.interviews.answer, {
    answers: [{ id: first.questions[0]!.id, answer: " about 300 " }],
  });
  await work(t, userId);
  await as.mutation(api.interviews.answer, { answers: [] });
  await work(t, userId);
}

it("asks, follows up, and puts the accepted line and its answers in the profile", async () => {
  const t = makeTest();
  const { as, userId, line } = await withLine(t);
  await as.mutation(api.interviews.start, { ...line, cvId: null, language: "en" });
  await interviewed(t, as, userId);
  expect(await as.query(api.interviews.get, {})).toEqual({
    statementId: line.statementId,
    cvId: null,
    rounds: 2,
    state: { kind: "proposal", text: "Handled nightly tests: about 300" },
  });
  await as.mutation(api.interviews.settle, { text: "Handled about 300 nightly tests" });
  const { entries } = await as.query(api.profile.get, {});
  expect(entries[0]?.entry.statements).toMatchObject([
    { id: line.statementId, text: "Handled about 300 nightly tests", sources: answersKept },
    { text: "Wrote reports" },
  ]);
  expect(await as.query(api.interviews.get, {})).toBeNull();
});

it("can be cancelled without a trace, and keeps the answers when the old line stays", async () => {
  const t = makeTest();
  const { as, userId, line, entry } = await withLine(t);
  const start = () => as.mutation(api.interviews.start, { ...line, cvId: null, language: "en" });
  const now = async () => (await as.query(api.profile.get, {})).entries[0]!.entry;
  await start();
  await as.mutation(api.interviews.cancel, {});
  expect(await now()).toEqual(entry);
  await start();
  await interviewed(t, as, userId);
  await as.mutation(api.interviews.settle, { text: null });
  expect((await now()).statements[0]).toMatchObject({
    text: "Handled nightly tests",
    sources: answersKept,
  });
});

it("nobody can ask about someone else's line, and there is a daily limit", async () => {
  const t = makeTest();
  const { as, line } = await withLine(t);
  const { as: bo } = await signedInAs(t);
  const args = { ...line, cvId: null, language: "en" as const };
  await expect(bo.mutation(api.interviews.start, args)).rejects.toSatisfy(
    refusedWith("ENTRY_NOT_FOUND"),
  );
  await expect(bo.mutation(api.interviews.settle, { text: "Hacked" })).rejects.toSatisfy(
    refusedWith("QUESTION_NOT_FOUND"),
  );
  for (let n = 0; n < 15; n++) {
    await as.mutation(api.interviews.start, args);
    await as.mutation(api.interviews.cancel, {});
  }
  await expect(as.mutation(api.interviews.start, args)).rejects.toSatisfy(
    refusedWith("QUESTIONS_LIMIT"),
  );
});

it("nothing can be accepted before there is a suggestion", async () => {
  const { as, line } = await withLine(makeTest());
  await as.mutation(api.interviews.start, { ...line, cvId: null, language: "en" });
  await expect(as.mutation(api.interviews.settle, { text: "Mine" })).rejects.toSatisfy(
    refusedWith("QUESTION_NOT_FOUND"),
  );
});

it("changes only the CV it was started from, and gives the profile the answers", async () => {
  const t = makeTest();
  const { as, userId, line } = await withLine(t);
  await as.mutation(api.targets.add, {
    requestId: "t1",
    country: "GB",
    cvLanguage: "en",
    inputs: [{ kind: "posting", text: samplePosting }],
  });
  const targetId = (await as.query(api.targets.list, {}))[0]!.id;
  const input = { kind: "posting", text: samplePosting } as const;
  const brief = checkTargetReading(samplePostingReading, input, new SequentialIds());
  await t.mutation(internal.targets.finish, {
    id: targetId,
    attempt: 1,
    result: { kind: "ready", brief },
  });
  await as.mutation(api.cvs.make, { targetId });
  const read = async () => (await as.query(api.cvs.get, { targetId }))!;
  const { id: cvId } = await read();
  const { entries } = await as.query(api.profile.get, {});
  const added: Wording = {
    summary: null,
    headings: [{ id: line.entryId, title: { text: "Tester", status: "original" } }],
    statements: entries[0]!.entry.statements.map(({ id, text }) => ({
      id,
      worded: { text, status: "original" },
    })),
  };
  const result = { kind: "ready" as const, matches: [], added };
  await t.mutation(internal.cvs.finish, { id: cvId, attempt: 1, result });

  await as.mutation(api.interviews.start, { ...line, cvId, language: "en" });
  await interviewed(t, as, userId);
  await as.mutation(api.interviews.settle, { text: "Ran about 300 nightly tests" });
  const cv = await read();
  expect(cv.cv?.wording.statements[0]?.worded).toEqual({
    text: "Ran about 300 nightly tests",
    status: "own",
  });
  expect(cv.outdated).toBe(false);
  const profile = await as.query(api.profile.get, {});
  expect(profile.entries[0]?.entry.statements[0]).toMatchObject({
    text: "Handled nightly tests",
    sources: answersKept,
  });
});
