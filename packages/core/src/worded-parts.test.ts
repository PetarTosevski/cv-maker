import type { ProfileSnapshot, Wording } from "@cv/protocol";
import { expect, it } from "vitest";
import { contextPart, hasSetting, wordedParts } from "./worded-parts.ts";

it("lists only the texts that are shown, next to the user's own words", () => {
  const sources = [{ kind: "typed" as const }];
  const snapshot: ProfileSnapshot = {
    contact: { fullName: "Ана" },
    entries: [
      {
        id: "e",
        entry: {
          details: { kind: "job", title: "Продавач", employer: "Буква" },
          sources,
          statements: [
            { id: "a", text: "Обучив колеги", sources },
            { id: "b", text: "Чистев", sources },
          ],
        },
      },
    ],
  };
  const text = (value: string) => ({ text: value, status: "reworded" as const });
  const wording: Wording = {
    summary: text("Shop assistant."),
    headings: [
      { id: "contact", title: text("Ana") },
      { id: "e", title: text("Shop Assistant"), place: text("Bukva") },
    ],
    statements: [
      { id: "a", worded: text("Trained colleagues") },
      { id: "b", worded: text("Cleaned") },
    ],
  };
  const statements = [{ id: "a", text: "Trained colleagues" }];
  const items = [
    {
      id: "e",
      title: "Shop Assistant",
      place: "Bukva",
      context: "",
      dates: "",
      statements,
      parts: [],
    },
  ];
  const document = {
    name: "Ana",
    headline: "",
    contact: [],
    contactAsList: false,
    photo: false,
    privacyLine: null,
    summary: null,
    sections: [{ kind: "job" as const, title: "", inline: false, items }],
  };
  expect(wordedParts(wording, snapshot, document).map(({ key, own }) => [key, own])).toEqual([
    ["contact.title", "Ана"],
    ["summary", undefined],
    ["e.title", "Продавач"],
    ["e.place", "Буква"],
    ["a", "Обучив колеги"],
  ]);
});

it("lists the line about an employer only where it is printed, as one that can be taken out", () => {
  const sources = [{ kind: "typed" as const }];
  const details = { kind: "job" as const, title: "Seller", employer: "Bukva", context: "A shop" };
  const entry = { details, sources, statements: [] };
  const snapshot: ProfileSnapshot = { contact: null, entries: [{ id: "e", entry }] };
  const text = (value: string) => ({ text: value, status: "reworded" as const });
  const wording: Wording = {
    summary: null,
    headings: [{ id: "e", title: text("Seller"), context: text("A bookshop") }],
    statements: [],
  };
  const document = (context: string) => ({
    name: "",
    headline: "",
    contact: [],
    contactAsList: false,
    photo: false,
    privacyLine: null,
    summary: null,
    sections: [
      {
        kind: "job" as const,
        title: "",
        inline: false,
        items: [
          {
            id: "e",
            title: "Seller",
            place: "Bukva",
            context,
            dates: "",
            statements: [],
            parts: [],
          },
        ],
      },
    ],
  });
  expect(wordedParts(wording, snapshot, document("A bookshop")).at(-1)).toEqual({
    key: "e.context",
    part: { kind: "heading", id: "e", field: "context" },
    worded: text("A bookshop"),
    own: "A shop",
    removes: true,
  });
  // Shortened to one line: nothing to change.
  expect(wordedParts(wording, snapshot, document("")).map(({ key }) => key)).toEqual(["e.title"]);

  expect(contextPart("e", entry).worded).toEqual({ text: "", status: "own" });
  expect(hasSetting(entry)).toBe(true);
  expect(hasSetting({ ...entry, details: { kind: "skill", name: "Excel" } })).toBe(false);
});

it("lists a client's name, its line and what was done for it under the employer", () => {
  const sources = [{ kind: "typed" as const }];
  const details = { kind: "job" as const, title: "Tester", employer: "Acme", client: "Нова Банка" };
  const statements = [{ id: "a", text: "Тестирав", sources }];
  const snapshot = {
    contact: null,
    entries: [{ id: "e", entry: { details, sources, statements } }],
  };
  const text = (value: string) => ({ text: value, status: "reworded" as const });
  const wording: Wording = {
    summary: null,
    headings: [{ id: "e", title: text("Tester"), place: text("Acme"), client: text("Nova Bank") }],
    statements: [{ id: "a", worded: text("Tested") }],
  };
  const shown = [{ id: "a", text: "Tested" }];
  const part = { id: "e", title: "Nova Bank", context: "", dates: "", statements: shown };
  const item = { id: "e", title: "Tester", place: "Acme", context: "", dates: "", statements: [] };
  const document = {
    name: "",
    headline: "",
    contact: [],
    contactAsList: false,
    photo: false,
    privacyLine: null,
    summary: null,
    sections: [
      { kind: "job" as const, title: "", inline: false, items: [{ ...item, parts: [part] }] },
    ],
  };
  expect(wordedParts(wording, snapshot, document).map(({ key, own }) => [key, own])).toEqual([
    ["e.title", "Tester"],
    ["e.place", "Acme"],
    ["e.client", "Нова Банка"],
    ["a", "Тестирав"],
  ]);
});
