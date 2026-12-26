import { Entry, type EntryDraft, type Source } from "@cv/protocol";
import { expect, it } from "vitest";
import { SequentialIds } from "./fakes/index.ts";
import { saveTypedEntry } from "./index.ts";

const cv = (passage: string): Source => ({ kind: "cv", documentId: "doc-1", passage });
const typed: Source = { kind: "typed" };

const imported: Entry = {
  details: { kind: "job", title: "Developer", employer: "Acme" },
  sources: [cv("Developer, Acme")],
  statements: [
    { id: "a", text: "Built the shop", sources: [cv("Built the shop")] },
    { id: "b", text: "Helped the team", sources: [cv("Helped the team")] },
  ],
};

const draft = (statements: string[], title = "Developer"): EntryDraft => ({
  details: { kind: "job", title, employer: "Acme" },
  statements,
});

it("a new entry is sourced to the user", () => {
  const entry = saveTypedEntry(draft(["Built the shop"]), null, new SequentialIds());
  expect(Entry.parse(entry)).toEqual({
    details: draft([]).details,
    sources: [typed],
    statements: [{ id: "id-1", text: "Built the shop", sources: [typed] }],
  });
});

it("a changed statement loses its CV source; the untouched one keeps it", () => {
  const entry = saveTypedEntry(
    draft(["Built the shop", "Led the team"]),
    imported,
    new SequentialIds(),
  );
  expect(entry.sources).toEqual(imported.sources);
  expect(entry.statements[0]).toEqual(imported.statements[0]);
  expect(entry.statements[1]).toEqual({ id: "b", text: "Led the team", sources: [typed] });
});

it("a changed job title is no longer sourced to the CV", () => {
  const entry = saveTypedEntry(draft([], "Lead Developer"), imported, new SequentialIds());
  expect(entry.sources).toEqual([typed]);
});

it("the same statement twice is stored once", () => {
  const entry = saveTypedEntry(draft(["Same", "Same"]), null, new SequentialIds());
  expect(entry.statements).toHaveLength(1);
});

it("a reworded line keeps its answers; a replaced one does not take them over", () => {
  const answer: Source = { kind: "answer", question: "How many orders?", answer: "about 40 a day" };
  const [shop, team] = imported.statements;
  const answered = {
    ...imported,
    statements: [{ ...shop!, sources: [...shop!.sources, answer] }, team!],
  };
  const save = (text: string) =>
    saveTypedEntry(draft([text, "Helped the team"]), answered, new SequentialIds()).statements[0];
  expect(save("Built the online shop")).toEqual({
    id: "a",
    text: "Built the online shop",
    sources: [typed, answer],
  });
  expect(save("Drove a van")).toEqual({ id: "id-1", text: "Drove a van", sources: [typed] });
});
