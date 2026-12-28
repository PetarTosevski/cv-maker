import type { ProfileSnapshot, Wording } from "@cv/protocol";
import { expect, it } from "vitest";
import { wordedParts } from "./worded-parts.ts";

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
    { id: "e", title: "Shop Assistant", place: "Bukva", context: "", dates: "", statements },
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
