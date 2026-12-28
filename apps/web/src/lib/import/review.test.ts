import type { Entry } from "@cv/protocol";
import { expect, it } from "vitest";
import { changeItem, keptEntries, startReview } from "./review";

const skill = (name: string): Entry => ({
  details: { kind: "skill", name },
  sources: [{ kind: "typed" }],
  statements: [],
});

it("starts with everything new ticked and duplicates unticked", () => {
  const proposal = { contact: null, entries: [skill("Canva"), skill("SEO")], leftOut: [] };
  const items = startReview(proposal, [skill("canva")]);
  expect(items.map(({ keep, already }) => [keep, already])).toEqual([
    [false, true],
    [true, false],
  ]);
  expect(keptEntries(changeItem(items, 1, { keep: false }))).toEqual([]);
});

it("passes on how the CV words a language level that still has to be picked", () => {
  const language = (name: string): Entry => ({
    details: { kind: "language", name },
    sources: [{ kind: "typed" }],
    statements: [],
  });
  const entries = [language("German"), language("French")];
  const proposal = {
    contact: null,
    entries,
    levelWords: [{ index: 1, words: "fluent" }],
    leftOut: [],
  };
  expect(startReview(proposal, []).map(({ levelWords }) => levelWords)).toEqual([
    undefined,
    "fluent",
  ]);
});
