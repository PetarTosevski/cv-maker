import type { Entry, LineQuestion } from "@cv/protocol";
import { expect, it } from "vitest";
import {
  ScriptedClaimReviewer,
  ScriptedLineInterviewer,
  ScriptedLineWriter,
  SequentialIds,
} from "./fakes/index.ts";
import { nextStep, settleLine, type LineInterviewer, type LineTask } from "./index.ts";

const sources = [{ kind: "typed" as const }];
const statement = { id: "a", text: "Handled nightly tests", sources };
const entry: Entry = {
  details: { kind: "job", title: "Tester" },
  sources,
  statements: [statement],
};
const task = (asked: LineQuestion[] = []): LineTask => ({
  details: entry.details,
  statement,
  others: [],
  style: "auto",
  asked,
});
const answered = (question: string, answer: string | null) => ({ id: question, question, answer });
const step = (asked: LineQuestion[], rounds: number, ai = {}) =>
  nextStep(
    {
      interviewer: new ScriptedLineInterviewer(),
      writer: new ScriptedLineWriter(),
      reviewer: new ScriptedClaimReviewer(),
      ...ai,
    },
    task(asked),
    { rounds, askIn: "en", writeIn: null },
    new SequentialIds(),
  );
const asking = (...questions: string[]): LineInterviewer => ({
  ask: () => Promise.resolve(questions),
});
const writing = (text: string) => ({ write: () => Promise.resolve(text) });

it("asks, follows up on the answers, then writes only what was said", async () => {
  expect(await step([], 0)).toMatchObject({
    kind: "asking",
    questions: [{ question: "How many?" }, { question: "Was that you or someone else?" }],
  });
  const first = [answered("How many?", "about 300"), answered("Was that you?", null)];
  expect(await step(first, 1)).toMatchObject({
    kind: "asking",
    questions: [{ question: "How often?" }],
  });
  expect(await step([...first, answered("How often?", null)], 2)).toEqual({
    kind: "proposal",
    text: "Handled nightly tests: about 300",
  });
});

it("drops questions that suggest a figure or repeat themselves, and asks four at most", async () => {
  const interviewer = asking("More than 100?", "Who?", "who?", "What?", "Why?", "When?", "Where?");
  const result = await step([], 0, { interviewer });
  expect(result.kind === "asking" && result.questions.map(({ question }) => question)).toEqual([
    "Who?",
    "What?",
    "Why?",
    "When?",
  ]);
});

it("writes nothing without an answer, and refuses a number nobody gave", async () => {
  expect(await step([answered("How many?", null)], 1)).toEqual({ kind: "nothing" });
  const known = [answered("How many?", "a lot")];
  expect(await step(known, 2, { writer: writing("Handled 500 nightly tests") })).toEqual({
    kind: "nothing",
  });
  expect(await step(known, 2, { writer: writing("handled nightly tests") })).toEqual({
    kind: "nothing",
  });
});

it("points at words that may claim too much", async () => {
  const known = [answered("How many?", "a lot")];
  expect(await step(known, 2, { writer: writing("Led a lot of nightly tests") })).toMatchObject({
    kind: "proposal",
    added: "Led",
  });
});

it("keeps the answers beside the line, with or without the new text", () => {
  const asked = [answered("How many?", "about 300"), answered("Who?", null)];
  const kept = settleLine(entry, "a", asked, null);
  expect(kept?.statements[0]).toEqual({
    ...statement,
    sources: [...sources, { kind: "answer", question: "How many?", answer: "about 300" }],
  });
  expect(settleLine(entry, "a", asked, "New")?.statements[0]).toMatchObject({
    id: "a",
    text: "New",
  });
  expect(settleLine(entry, "gone", asked, "New")).toBeNull();
  expect(settleLine(entry, "gone", [], null)).toBeNull();
});
