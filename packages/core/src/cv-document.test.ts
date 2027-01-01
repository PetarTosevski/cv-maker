import { NO_EXTRAS } from "./extras.ts";
import { EntryKind, type CvPlan, type Entry, type ProfileSnapshot } from "@cv/protocol";
import { expect, it } from "vitest";
import { CV_LAYOUTS } from "./cv-layouts.ts";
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
  country: "GB",
  extras: NO_EXTRAS,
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
    contact: [
      { label: "Email", value: "elena@example.com" },
      { label: "Location", value: "Skopje" },
    ],
    contactAsList: false,
    photo: false,
    privacyLine: null,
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
            // An employer keeps its own name in every language.
            place: "Буква",
            context: "",
            dates: "03/2017 – 2019",
            statements: [{ id: "s1", text: "Trained two colleagues" }],
            parts: [],
          },
        ],
      },
      {
        kind: "language",
        title: "Languages",
        inline: true,
        items: [
          {
            id: "mk",
            title: "Macedonian (native)",
            place: "",
            context: "",
            dates: "",
            statements: [],
            parts: [],
          },
        ],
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
  expect(kinds("europass")).toEqual(["job", "language", "skill"]);
});

it("shows personal details only when switched on and allowed in the country", () => {
  const born = { ...snapshot, contact: { ...snapshot.contact!, birthDate: "1990-03-12" } };
  const all = { photo: true, birthDate: true, privacyLine: true };
  const cv = (country: CvParts["country"], extras = all) =>
    buildCv({ ...parts, snapshot: born, country, extras });
  const birthDate = { label: "Date of birth", value: "Date of birth: 12 March 1990" };
  expect(cv("IT").photo).toBe(true);
  expect(cv("IT").privacyLine).toMatch(/^Autorizzo/);
  expect(cv("IT").contact).toContainEqual(birthDate);
  expect(cv("IT", NO_EXTRAS)).toMatchObject({ photo: false, privacyLine: null });
  expect(cv("IT", NO_EXTRAS).contact).not.toContainEqual(birthDate);
  expect(cv("GB")).toMatchObject({ photo: false, privacyLine: null });
  expect(cv("GB").contact).not.toContainEqual(birthDate);
});

it("every layout has a place for every kind of entry, except what the summary speaks for", () => {
  const printed = EntryKind.options.filter((kind) => kind !== "about");
  for (const { sections } of Object.values(CV_LAYOUTS)) {
    expect([...sections].sort()).toEqual([...printed].sort());
  }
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

it("names known sites in the contact line and shows where a project can be seen", () => {
  const contact = {
    ...snapshot.contact!,
    link: "https://www.linkedin.com/in/elena",
    link2: "https://elena.example.com/",
  };
  const project = {
    id: "p1",
    entry: {
      details: { kind: "project" as const, name: "Shop site", link: "https://shop.example.com" },
      sources: [{ kind: "typed" as const }],
      statements: [],
    },
  };
  const plan = {
    ...parts.plan,
    items: [
      ...parts.plan.items,
      {
        entryId: "p1",
        decision: "keep" as const,
        reason: { kind: "ROOM" as const },
        statementIds: [],
        leftOut: [],
      },
    ],
  };
  const document = buildCv({
    ...parts,
    plan,
    snapshot: { contact, entries: [...snapshot.entries, project] },
  });
  expect(document.contact.slice(-2)).toEqual([
    { label: "LinkedIn", value: "linkedin.com/in/elena" },
    { label: "Website", value: "elena.example.com" },
  ]);
  expect(document.sections.find(({ kind }) => kind === "project")?.items[0]?.place).toBe(
    "shop.example.com",
  );
});

it("never prints what the user says about themselves", () => {
  const about = {
    id: "about",
    entry: {
      details: { kind: "about" as const },
      sources: [{ kind: "typed" as const }],
      statements: [{ id: "a1", text: "Likes numbers", sources: [{ kind: "typed" as const }] }],
    },
  };
  const plan = {
    ...parts.plan,
    items: [
      ...parts.plan.items,
      {
        entryId: "about",
        decision: "keep" as const,
        reason: { kind: "ALWAYS" as const },
        statementIds: ["a1"],
        leftOut: [],
      },
    ],
  };
  const snapshot2 = { ...snapshot, entries: [...snapshot.entries, about] };
  const document = buildCv({ ...parts, plan, snapshot: snapshot2 });
  expect(JSON.stringify(document)).not.toContain("Likes numbers");
  expect(document.sections.map(({ kind }) => kind)).not.toContain("about");
});

it("prints work for several clients of one employer under that employer once", () => {
  const at = (id: string, more: object, line: string) => ({
    id,
    entry: {
      details: { kind: "job" as const, title: "Tester", employer: "Acme", ...more },
      sources,
      statements: [{ id: `${id}.1`, text: line, sources }],
    },
  });
  const bank = at("bank", { client: "Nova Bank", start: "2021-02", end: "2022-06" }, "Tested");
  const shop = at("shop", { client: "Shopko", start: "2022-07", current: true }, "Automated");
  const own = at("own", { start: "2021-02", current: true }, "Led four testers");
  const before = at("before", { client: "Old Post", start: "2019", end: "2020-12" }, "Checked");
  const build = (entries: (typeof bank)[], dropped: string[] = []) => {
    const items = entries.map(({ id }) => ({
      ...item(id, [`${id}.1`]),
      ...(dropped.includes(id) && { decision: "drop" as const, statementIds: [] }),
    }));
    return buildCv({
      ...parts,
      snapshot: { contact: null, entries },
      plan: { ...plan, items },
      wording: {
        summary: null,
        headings: [
          {
            id: "bank",
            title: { text: "Tester", status: "original" },
            client: { text: "Нова Банка", status: "reworded" },
            context: { text: "A retail bank.", status: "reworded" },
          },
        ],
        statements: [],
      },
    }).sections[0]?.items;
  };

  expect(build([bank, shop, own])).toEqual([
    {
      id: "own",
      title: "Tester",
      place: "Acme",
      context: "",
      dates: "02/2021 – present",
      statements: [{ id: "own.1", text: "Led four testers" }],
      parts: [
        {
          id: "shop",
          title: "Shopko",
          context: "",
          dates: "07/2022 – present",
          statements: [{ id: "shop.1", text: "Automated" }],
        },
        {
          id: "bank",
          title: "Нова Банка",
          context: "A retail bank.",
          dates: "02/2021 – 06/2022",
          statements: [{ id: "bank.1", text: "Tested" }],
        },
      ],
    },
  ]);
  // The employer's dates stay whole when a client is left out, and the first
  // client shown lends the heading when nothing was for the employer itself.
  expect(build([bank, shop], ["bank"])).toMatchObject([
    { id: "shop", dates: "02/2021 – present", statements: [], parts: [{ id: "shop" }] },
  ]);
  expect(build([bank, shop], ["bank", "shop"])).toBeUndefined();
  // One client for the whole time: its dates are the employer's, said once.
  expect(build([shop])).toMatchObject([
    { dates: "07/2022 – present", parts: [{ title: "Shopko", dates: "" }] },
  ]);
  // Another job title, or a long time away, is another heading.
  const senior = {
    ...shop,
    entry: { ...shop.entry, details: { ...shop.entry.details, title: "Lead" } },
  };
  expect(build([bank, senior])?.map(({ title, parts: under }) => [title, under.length])).toEqual([
    ["Lead", 1],
    ["Tester", 1],
  ]);
  expect(build([shop, before])?.map(({ dates }) => dates)).toEqual([
    "07/2022 – present",
    "2019 – 12/2020",
  ]);
});
