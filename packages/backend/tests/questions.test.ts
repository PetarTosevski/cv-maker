import type { EntryDraft } from "@cv/protocol";
import { checkQuestions } from "@cv/core";
import { ScriptedQuestionWriter, SequentialIds } from "@cv/core/fakes";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled writer stays scheduled; each test runs the scripted one itself.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const draft: EntryDraft = {
  details: { kind: "job", title: "Shop assistant", employer: "Bukva" },
  statements: ["Trained colleagues", "Served 80 customers a day", "Ordered books"],
};

async function asked(t: TestBackend) {
  const { as } = await signedInAs(t);
  await as.mutation(api.profile.addEntry, { requestId: "r1", draft });
  await as.mutation(api.questions.start, { language: "en" });
  const row = await t.run(async (ctx) => (await ctx.db.query("profileQuestions").first())!);
  const args = { id: row._id, attempt: row.attempt };
  const { entries } = (await t.query(internal.questions.toAsk, args))!;
  const questions = checkQuestions(
    await new ScriptedQuestionWriter().ask(entries),
    entries,
    new SequentialIds(),
  );
  await t.mutation(internal.questions.finish, { ...args, result: { kind: "ready", questions } });
  return as;
}

it("asks about lines without a number and keeps the answer beside the line", async () => {
  const as = await asked(makeTest());
  const { questions } = await as.query(api.questions.get, {});
  expect(questions.map(({ question }) => question)).toEqual([
    "How many? (Trained colleagues)",
    "How many? (Ordered books)",
  ]);
  const [first, second] = questions;
  await as.mutation(api.questions.answer, { questionId: first!.id, answer: " about 12 " });
  await as.mutation(api.questions.skip, { questionId: second!.id });

  const { entries } = await as.query(api.profile.get, {});
  expect(entries[0]?.entry.statements[0]).toMatchObject({
    text: "Trained colleagues",
    sources: [
      { kind: "typed" },
      { kind: "answer", question: "How many? (Trained colleagues)", answer: "about 12" },
    ],
  });
  expect(await as.query(api.questions.get, {})).toEqual({
    state: { kind: "ready" },
    questions: [],
    canAsk: false,
  });
  await expect(as.mutation(api.questions.start, { language: "en" })).rejects.toSatisfy(
    refusedWith("NOTHING_TO_ASK"),
  );
});

it("an answer can't be given twice or to someone else's question", async () => {
  const t = makeTest();
  const as = await asked(t);
  const { as: bo } = await signedInAs(t);
  const [question] = (await as.query(api.questions.get, {})).questions;
  const args = { questionId: question!.id, answer: "12" };
  const notFound = refusedWith("QUESTION_NOT_FOUND");
  await expect(bo.mutation(api.questions.answer, args)).rejects.toSatisfy(notFound);
  await as.mutation(api.questions.answer, args);
  await expect(as.mutation(api.questions.answer, args)).rejects.toSatisfy(notFound);
});

it("forgets the question when its line is deleted", async () => {
  const as = await asked(makeTest());
  const { entries } = await as.query(api.profile.get, {});
  await as.mutation(api.profile.deleteEntry, { id: entries[0]!.id });
  expect((await as.query(api.questions.get, {})).questions).toEqual([]);
});
