import type { Entry } from "@cv/protocol";
import { expect, it } from "vitest";
import { SequentialIds } from "./fakes/index.ts";
import { addAnswer, checkQuestions, factsOf, linesToAsk } from "./index.ts";

const sources = [{ kind: "typed" as const }];
const entry: Entry = {
  details: { kind: "job", title: "Shop assistant", employer: "Bukva" },
  sources,
  statements: [
    { id: "a", text: "Trained new colleagues", sources },
    { id: "b", text: "Served 80 customers a day", sources },
    { id: "c", text: "Ordered books", sources },
  ],
};
const entries = [{ id: "e", entry }];
const idsOf = (list: typeof entries) =>
  list.flatMap((item) => item.entry.statements.map(({ id }) => id));

it("asks only about lines without a number that were not answered or skipped", () => {
  expect(idsOf(linesToAsk(entries, ["c"]))).toEqual(["a"]);
  const answered = addAnswer(entry, { statementId: "a", question: "How many?" }, "two");
  expect(idsOf(linesToAsk([{ id: "e", entry: answered! }], []))).toEqual(["c"]);
});

it("refuses a question that suggests a figure, repeats a line or knows no such line", () => {
  const asked = [
    { statementId: "a", question: "Was it more than 10 colleagues?" },
    { statementId: "a", question: "How many colleagues did you train?" },
    { statementId: "a", question: "What did they learn?" },
    { statementId: "x", question: "What was it?" },
  ];
  expect(checkQuestions(asked, entries, new SequentialIds())).toEqual([
    {
      id: "id-1",
      entryId: "e",
      statementId: "a",
      question: "How many colleagues did you train?",
    },
  ]);
});

it("keeps the answer beside the user's own line", () => {
  const next = addAnswer(entry, { statementId: "a", question: "How many?" }, "about 12")!;
  expect(next.statements[0]?.text).toBe("Trained new colleagues");
  expect(factsOf(next.statements[0]!)).toContain("about 12");
  expect(addAnswer(entry, { statementId: "gone", question: "?" }, "1")).toBeNull();
});
