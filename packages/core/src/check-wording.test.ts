import type { Entry } from "@cv/protocol";
import { expect, it } from "vitest";
import { checkWording, claimsOf, type WritingDraft, type WritingTask } from "./index.ts";

const sources = [{ kind: "typed" as const }];
const entry: Entry = {
  details: { kind: "job", title: "Продавач", employer: "Буква", start: "2017", end: "2019" },
  sources,
  statements: [
    { id: "s1", text: "Обучив двајца колеги", sources },
    { id: "s2", text: "Ја зголемив продажбата за 12%", sources },
  ],
};
const task: WritingTask = {
  language: "en",
  brief: { title: "Shop manager", requirements: [] },
  entries: [{ id: "e1", entry }],
  contact: null,
  summary: true,
  style: "auto",
};
const draft: WritingDraft = {
  summary: "Shop assistant who trained colleagues.",
  headings: [{ id: "e1", title: "Shop Assistant", place: "Bukva", location: "" }],
  statements: [
    { id: "s1", text: "Trained two colleagues" },
    { id: "s2", text: "Increased sales by 12%" },
  ],
};
const worded = (d: WritingDraft, findings: { id: string; added: string }[] = []) =>
  checkWording(d, task, findings);
const withStatement = (text: string) => ({ ...draft, statements: [{ id: "s2", text }] });

it("accepts a faithful translation", () => {
  const { summary, headings, statements } = worded(draft);
  expect(summary?.status).toBe("reworded");
  expect(headings[0]?.title).toEqual({ text: "Shop Assistant", status: "reworded" });
  expect(statements.map((s) => s.worded.status)).toEqual(["reworded", "reworded"]);
});

it("replaces a sentence with an invented number by the user's own words", () => {
  const { statements } = worded(withStatement("Increased sales by 40%"));
  expect(statements[1]?.worded).toEqual({
    text: "Ја зголемив продажбата за 12%",
    status: "original",
  });
});

it("lets a line use a number the user gave in an answer, and no other", () => {
  const [first, second] = entry.statements;
  const answer = { kind: "answer" as const, question: "Колку продавници?", answer: "околу 3" };
  const answered = { ...second!, sources: [...sources, answer] };
  const asked: WritingTask = {
    ...task,
    entries: [{ id: "e1", entry: { ...entry, statements: [first!, answered] } }],
  };
  const write = (text: string) =>
    checkWording(withStatement(text), asked, []).statements[1]?.worded;
  expect(write("Increased sales by 12% in about 3 shops")?.status).toBe("reworded");
  expect(write("Increased sales by 12% in 5 shops")).toEqual({
    text: "Ја зголемив продажбата за 12%",
    status: "original",
  });
});

it("uses the user's own words for anything the writer skipped", () => {
  expect(worded(withStatement("")).statements.map((s) => s.worded.status)).toEqual([
    "original",
    "original",
  ]);
});

it("marks what the reviewer found, with the words in question", () => {
  const { statements } = worded(draft, [{ id: "s1", added: "Led" }]);
  expect(statements[0]?.worded).toMatchObject({ status: "check", added: "Led" });
});

it("leaves out a summary with an invented number", () => {
  expect(worded({ ...draft, summary: "10 years in retail" }).summary).toBeNull();
});

it("never changes names that are already in the right alphabet", () => {
  const { headings } = checkWording(draft, { ...task, language: "mk" }, []);
  expect(headings[0]?.title).toEqual({ text: "Продавач", status: "original" });
});

it("sends every changed text to the reviewer, and nothing that is already refused", () => {
  expect(claimsOf(draft, task).map(({ id }) => id)).toEqual(["summary", "e1", "s1", "s2"]);
  expect(claimsOf(withStatement("Up 40%"), task).map(({ id }) => id)).toEqual(["summary", "e1"]);
});

it("never translates the title of a publication", () => {
  const publication: Entry = {
    details: { kind: "publication", name: "За книгите", venue: "Современост" },
    sources,
    statements: [],
  };
  const heading = { id: "p", title: "About Books", place: "Sovremenost", location: "" };
  const { headings } = checkWording(
    { ...draft, headings: [heading] },
    { ...task, entries: [{ id: "p", entry: publication }] },
    [],
  );
  expect(headings[0]).toEqual({
    id: "p",
    title: { text: "За книгите", status: "original" },
    place: { text: "Современост", status: "original" },
  });
});

it("counts the line under the user's name as a source for the summary", () => {
  const contact = { fullName: "Ана", headline: "Technical analyst" };
  const [claim] = claimsOf(draft, { ...task, contact });
  expect(claim?.id).toBe("summary");
  expect(claim?.source.startsWith("Technical analyst\n")).toBe(true);
});

it("takes a short line about the employer, asks about one that says more, and refuses a new number", () => {
  const described: Entry = {
    ...entry,
    details: {
      ...entry.details,
      kind: "job",
      title: "Продавач",
      context: "Книжарница со три продавници",
    },
  };
  const withContext = { ...task, entries: [{ id: "e1", entry: described }] };
  const line = (context: string) => ({
    ...draft,
    headings: [{ id: "e1", title: "Shop Assistant", place: "Bukva", location: "", context }],
  });
  const faithful = line("A bookshop with three shops");
  expect(claimsOf(faithful, withContext).map(({ id }) => id)).toContain("e1:context");
  expect(checkWording(faithful, withContext, []).headings[0]?.context).toEqual({
    text: "A bookshop with three shops",
    status: "reworded",
  });
  const flagged = [{ id: "e1:context", added: "largest" }];
  expect(checkWording(faithful, withContext, flagged).headings[0]?.context).toEqual({
    text: "A bookshop with three shops",
    status: "check",
    added: "largest",
  });
  const numbered = checkWording(line("A bookshop with 30 shops"), withContext, []);
  expect(numbered.headings[0]).not.toHaveProperty("context");
  expect(checkWording(faithful, task, []).headings[0]).not.toHaveProperty("context");
});

it("checks the name of a client like the name of an employer", () => {
  const forClient: WritingTask = {
    ...task,
    entries: [
      {
        id: "e1",
        entry: {
          ...entry,
          details: { kind: "job", title: "Продавач", employer: "Буква", client: "Нова Банка" },
        },
      },
    ],
  };
  const [heading] = draft.headings;
  const named = { ...draft, headings: [{ ...heading!, client: "Nova Bank" }] };
  expect(claimsOf(named, forClient).find(({ id }) => id === "e1")).toEqual({
    id: "e1",
    source: "Продавач | Буква | Нова Банка",
    text: "Shop Assistant | Bukva | Nova Bank",
  });
  expect(checkWording(named, forClient, []).headings[0]?.client).toEqual({
    text: "Nova Bank",
    status: "reworded",
  });
  // A writer that says nothing about the client leaves the profile's own name.
  expect(checkWording(draft, forClient, []).headings[0]?.client).toEqual({
    text: "Нова Банка",
    status: "original",
  });
});

it("prints the person's name as they wrote it unless what came back is that name", () => {
  const contact = { fullName: "Елена Маркова", headline: "Продавач", location: "Скопје" };
  const top = (title: string, place: string) => {
    const headings = [{ id: "contact", title, place, location: "Skopje" }];
    const [heading] = checkWording({ ...draft, headings }, { ...task, contact }, []).headings;
    return [heading?.title.text, heading?.place?.text, heading?.location?.text];
  };
  expect(top("Elena Markova", "Shop Assistant")).toEqual([
    "Elena Markova",
    "Shop Assistant",
    "Skopje",
  ]);
  // The name and the line under it changed places.
  expect(top("Shop Assistant", "Elena Markova")).toEqual(["Елена Маркова", "Продавач", "Скопје"]);
  expect(top("Elena Petrova", "Shop Assistant")).toEqual(["Елена Маркова", "Продавач", "Скопје"]);
});
