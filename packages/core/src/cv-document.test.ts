import type { CvPlan, Entry, ProfileSnapshot } from "@cv/protocol";
import { expect, it } from "vitest";
import {
  buildCv,
  checkWording,
  keepSettled,
  mergeWording,
  missingWriting,
  type CvParts,
} from "./index.ts";

const sources = [{ kind: "typed" as const }];
const job: Entry = {
  details: { kind: "job", title: "Продавач", employer: "Буква", start: "2017-03", end: "2019" },
  sources,
  statements: [
    { id: "s1", text: "Обучив двајца колеги", sources },
    { id: "s2", text: "Чистев", sources },
  ],
};
const snapshot: ProfileSnapshot = {
  contact: { fullName: "Елена Маркова", email: "elena@example.com", location: "Скопје" },
  entries: [
    { id: "job", entry: job },
    {
      id: "mk",
      entry: {
        details: { kind: "language", name: "македонски", level: "native" },
        sources,
        statements: [],
      },
    },
  ],
};
const item = (entryId: string, statementIds: string[]) => ({
  entryId,
  decision: "keep" as const,
  reason: { kind: "ALWAYS" as const },
  statementIds,
  leftOut: [],
});
const plan: CvPlan = {
  items: [item("job", ["s1"]), item("mk", [])],
  unmetIds: [],
  partlyIds: [],
  maxPages: 2,
};
const parts: CvParts = {
  plan,
  snapshot,
  brief: { title: "Shop manager", requirements: [] },
  language: "en",
  wording: null,
  layout: "classic",
  style: "auto",
};
const written = () => {
  const heading = (id: string, title: string, place = "", location = "") => ({
    id,
    title,
    place,
    location,
  });
  const draft = {
    summary: "Shop assistant.",
    headings: [
      heading("contact", "Elena Markova", "", "Skopje"),
      heading("job", "Shop Assistant", "Bukva"),
      heading("mk", "Macedonian"),
    ],
    statements: [{ id: "s1", text: "Trained two colleagues" }],
  };
  return checkWording(draft, missingWriting(parts)!, []);
};

it("asks for wording only of what is shown", () => {
  const task = missingWriting(parts);
  expect(task?.entries[0]?.entry.statements.map(({ id }) => id)).toEqual(["s1"]);
  expect(task?.contact?.fullName).toBe("Елена Маркова");
});

it("puts the CV together in its own language", () => {
  expect(buildCv({ ...parts, wording: written() })).toEqual({
    name: "Elena Markova",
    headline: "",
    contact: ["elena@example.com", "Skopje"],
    summary: { title: "Profile", text: "Shop assistant." },
    sections: [
      {
        kind: "job",
        title: "Work experience",
        inline: false,
        items: [
          {
            id: "job",
            title: "Shop Assistant",
            place: "Bukva",
            dates: "03/2017 – 2019",
            statements: [{ id: "s1", text: "Trained two colleagues" }],
          },
        ],
      },
      {
        kind: "language",
        title: "Languages",
        inline: true,
        items: [{ id: "mk", title: "Macedonian (native)", place: "", dates: "", statements: [] }],
      },
    ],
  });
});

it("writing the lines again keeps what the user wrote or confirmed", () => {
  const line = (id: string, status: "own" | "confirmed" | "reworded") => ({
    id,
    worded: { text: id, status },
  });
  const wording = {
    ...written(),
    statements: [line("a", "own"), line("b", "confirmed"), line("c", "reworded")],
  };
  expect(keepSettled(wording).statements.map(({ id }) => id)).toEqual(["a", "b"]);
  expect(keepSettled(wording).headings).toEqual(wording.headings);
});

it("the hybrid layout starts with skills and still shows the dated jobs", () => {
  const skill: Entry = { details: { kind: "skill", name: "Excel" }, sources, statements: [] };
  const withSkill = {
    ...parts,
    snapshot: { ...snapshot, entries: [...snapshot.entries, { id: "x", entry: skill }] },
    plan: { ...plan, items: [...plan.items, item("x", [])] },
  };
  const kinds = (layout: CvParts["layout"]) =>
    buildCv({ ...withSkill, layout }).sections.map(({ kind }) => kind);
  expect(kinds("classic")).toEqual(["job", "skill", "language"]);
  expect(kinds("hybrid")).toEqual(["skill", "job", "language"]);
});

it("later asks only for what is new, and keeps what the user confirmed", () => {
  const wording = written();
  expect(missingWriting({ ...parts, wording })).toBeNull();
  const more = { ...plan, items: [item("job", ["s1", "s2"]), item("mk", [])] };
  const task = missingWriting({ ...parts, plan: more, wording });
  expect(task).toMatchObject({ contact: null, summary: false });
  expect(task?.entries.map(({ entry }) => entry.statements.map(({ id }) => id))).toEqual([["s2"]]);

  const confirmed = {
    ...wording,
    statements: [{ id: "s1", worded: { text: "Trained two people", status: "own" as const } }],
  };
  const statement = (id: string, text: string) => ({
    id,
    worded: { text, status: "reworded" as const },
  });
  const added = {
    summary: null,
    headings: [],
    statements: [statement("s1", "x"), statement("s2", "Cleaned")],
  };
  expect(mergeWording(confirmed, added).statements.map(({ worded }) => worded.text)).toEqual([
    "Trained two people",
    "Cleaned",
  ]);
});
