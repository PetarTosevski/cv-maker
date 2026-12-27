import type { LineTask } from "@cv/core";
import { expect, it } from "vitest";
import { ClaudeLineInterviewer } from "./claude-line-interviewer.ts";
import { ClaudeLineWriter } from "./claude-line-writer.ts";
import { describeLine } from "./describe-line.ts";
import { stubClaude } from "./stub-claude.ts";

const task: LineTask = {
  details: { kind: "job", title: "Tester", employer: "Acme" },
  statement: { id: "a", text: "Handled nightly tests", sources: [{ kind: "typed" }] },
  others: ["Wrote reports"],
  style: "xyz",
  asked: [
    { id: "q1", question: "How many?", answer: "about 300" },
    { id: "q2", question: "Where did they run?", answer: null },
  ],
};

it("tells the AI what was said and what the person doesn't know", () => {
  const text = describeLine(task);
  expect(text).toContain("title: Tester; employer: Acme");
  expect(text).toContain("Wrote reports");
  expect(text).toContain("asked: How many?\nanswered: about 300");
  expect(text).toContain("asked: Where did they run?\nanswered: (doesn't know)");
});

it("hands on the questions and the line", async () => {
  const asking = stubClaude({ text: JSON.stringify({ questions: ["Who?"] }) }).claude;
  expect(await new ClaudeLineInterviewer(asking).ask(task, "en", 2)).toEqual(["Who?"]);
  const writing = stubClaude({ text: JSON.stringify({ line: "Ran tests" }) }).claude;
  expect(await new ClaudeLineWriter(writing).write(task, null)).toBe("Ran tests");
});
