import type { LetterTask, ProfileEntries } from "@cv/core";
import { expect, it } from "vitest";
import { ClaudeClaimReviewer } from "./claude-claim-reviewer.ts";
import { ClaudeCvMatcher } from "./claude-cv-matcher.ts";
import { ClaudeCvWriter } from "./claude-cv-writer.ts";
import { ClaudeLetterReviewer } from "./claude-letter-reviewer.ts";
import { ClaudeLetterWriter } from "./claude-letter-writer.ts";
import { stubClaude } from "./stub-claude.ts";

const answering = (answer: object) => stubClaude({ text: JSON.stringify(answer) }).claude;
const sources = [{ kind: "typed" as const }];
const entries: ProfileEntries = [
  {
    id: "entry-long-id",
    entry: {
      details: { kind: "job", title: "Buyer", employer: "Acme" },
      sources,
      statements: [{ id: "statement-long-id", text: "Bought tea", sources }],
    },
  },
];

it("turns the short names back into ids and ignores ones it never gave out", async () => {
  const requirement = { id: "req", text: "Buying", importance: "must", basis: "posting" } as const;
  const matches = [
    { requirement: "R1", experience: "S1", strong: true },
    { requirement: "R1", experience: "E1", strong: false },
    { requirement: "R9", experience: "S1", strong: true },
    { requirement: "R1", experience: "S99", strong: true },
  ];
  expect(await new ClaudeCvMatcher(answering({ matches })).match(entries, [requirement])).toEqual([
    {
      requirementId: "req",
      entryId: "entry-long-id",
      statementId: "statement-long-id",
      strength: "strong",
    },
    { requirementId: "req", entryId: "entry-long-id", strength: "partial" },
  ]);
});

it("gives each wording back to what it belongs to", async () => {
  const claude = answering({
    summary: "",
    headings: [
      { ref: "CONTACT", title: "Ana", place: "", location: "", client: "", context: "" },
      { ref: "E1", title: "Buyer", place: "Acme", location: "", client: "", context: "A shop" },
    ],
    statements: [
      { ref: "S1", text: "Bought tea" },
      { ref: "S7", text: "?" },
    ],
  });
  const draft = await new ClaudeCvWriter(claude).write({
    language: "en",
    brief: { title: "Buyer", requirements: [] },
    entries,
    contact: { fullName: "Ana" },
    summary: false,
    style: "auto",
  });
  expect(draft.headings.map(({ id }) => id)).toEqual(["contact", "entry-long-id"]);
  expect(draft.statements).toEqual([{ id: "statement-long-id", text: "Bought tea" }]);
});

it("reports the unsupported words of a claim", async () => {
  const claude = answering({ findings: [{ ref: "C1", added: " led " }] });
  const claims = [{ id: "x", source: "Helped", text: "Led" }];
  expect(await new ClaudeClaimReviewer(claude).review(claims)).toEqual([{ id: "x", added: "led" }]);
});

it("writes a letter from the job and the person, and maps findings back to paragraphs", async () => {
  const task: LetterTask = {
    language: "en",
    brief: { title: "Tea buyer", employer: "Lipa", requirements: [] },
    entries,
    name: "Ana",
  };
  const { claude, sent } = stubClaude({ text: JSON.stringify({ paragraphs: ["Dear team,"] }) });
  expect(await new ClaudeLetterWriter(claude).write(task)).toEqual({ paragraphs: ["Dear team,"] });
  expect(JSON.stringify(sent[0])).toContain("Bought tea");

  const claims = [
    { id: "0", source: "known", text: "Dear team," },
    { id: "1", source: "known", text: "I led buying." },
  ];
  const findings = [
    { ref: "P2", added: " led " },
    { ref: "P7", added: "x" },
    { ref: "P1", added: " " },
  ];
  expect(await new ClaudeLetterReviewer(answering({ findings })).review(claims)).toEqual([
    { id: "1", added: "led" },
  ]);
  expect(await new ClaudeLetterReviewer(answering({ findings })).review([])).toEqual([]);
});
