import type { CvPlan, Entry, ProfileSnapshot, TargetBrief } from "@cv/protocol";
import { expect, it } from "vitest";
import { checkLetter, editLetter, letterClaims, letterTask, personFacts } from "./cover-letter.ts";
import { ScriptedLetterReviewer, ScriptedLetterWriter } from "./fakes/index.ts";

const sources = [{ kind: "typed" as const }];
const job: Entry = {
  details: { kind: "job", title: "Marketing Specialist", employer: "Lipa", start: "2021" },
  sources,
  statements: [
    { id: "s1", text: "Planned 4 product launches", sources },
    { id: "s2", text: "Answered the phone", sources },
  ],
};
const hobby: Entry = { details: { kind: "skill", name: "Sewing" }, sources, statements: [] };
const snapshot: ProfileSnapshot = {
  contact: { fullName: "Elena Markova" },
  entries: [
    { id: "job", entry: job },
    { id: "hobby", entry: hobby },
  ],
};
const brief: TargetBrief = {
  title: "Marketing Manager",
  employer: "Lipa Tea Company",
  requirements: [{ id: "r1", text: "3+ years of marketing", importance: "must", basis: "posting" }],
};
const plan = {
  items: [
    { entryId: "job", decision: "keep", statementIds: ["s1"] },
    { entryId: "hobby", decision: "drop", statementIds: [] },
  ],
} as unknown as CvPlan;
const task = letterTask({ plan, snapshot, brief, language: "en" });

it("is written only from what the CV shows", () => {
  expect(personFacts(task)).toBe(
    "Elena Markova\n(job) title: Marketing Specialist; employer: Lipa; start: 2021\n- Planned 4 product launches",
  );
});

it("names what the reviewer found and stays whole", async () => {
  const draft = await new ScriptedLetterWriter().write(task);
  const claims = letterClaims(draft, task);
  expect(claims).toHaveLength(4);
  expect(claims[0]?.source).toContain("ABOUT THE JOB\nMarketing Manager, Lipa Tea Company");
  const letter = checkLetter(draft, task, await new ScriptedLetterReviewer().review(claims));
  expect(letter).toEqual({
    text: "Dear Hiring Manager,\n\nI am applying for the job of Marketing Manager.\n\nLed 4 product launches.\n\nYours sincerely,\nElena Markova",
    doubts: ["Led"],
  });
});

it("doubts a number that is in neither the profile nor the job", () => {
  const draft = {
    paragraphs: ["I have 3 years of marketing and ran 12 launches, 4 of them alone."],
  };
  expect(checkLetter(draft, task, [])?.doubts).toEqual(["12"]);
});

it("has no letter when nothing was written", () => {
  expect(checkLetter({ paragraphs: [" ", ""] }, task, [])).toBeNull();
});

it("forgets a doubt once the user has changed those words", () => {
  const letter = { text: "Led 12 launches.", doubts: ["Led", "12"] };
  expect(editLetter(letter, "Planned 12 launches.")).toEqual({
    text: "Planned 12 launches.",
    doubts: ["12"],
  });
});
