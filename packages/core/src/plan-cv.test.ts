import { CvPlan, type Entry, type Importance, type Match, type Requirement } from "@cv/protocol";
import { describe, expect, it } from "vitest";
import { planCv, type PlanInput } from "./index.ts";

const sources = [{ kind: "typed" as const }];

function job(id: string, start: string, end: string | null, lines: string[] = []) {
  const entry: Entry = {
    details: {
      kind: "job",
      title: id,
      employer: "Acme",
      start,
      ...(end === null ? { current: true } : { end }),
    },
    sources,
    statements: lines.map((text, n) => ({ id: `${id}.${n}`, text, sources })),
  };
  return { id, entry };
}
const other = (id: string, details: Entry["details"]) => ({
  id,
  entry: { details, sources, statements: [] },
});
const requirement = (id: string, importance: Importance = "must"): Requirement => ({
  id,
  text: id,
  importance,
  basis: "posting",
});
/** "sales<shop.0" reads: requirement `sales` is shown by statement `shop.0`; "~" means partly. */
function match(code: string): Match {
  const [, requirementId = "", sign, target = ""] = /^(\w+)([<~])(.+)$/.exec(code) ?? [];
  const [entryId = "", line] = target.split(".");
  return {
    requirementId,
    entryId,
    ...(line === undefined ? {} : { statementId: target }),
    strength: sign === "<" ? "strong" : "partial",
  };
}

function plan(entries: PlanInput["entries"], matches: string[], more: Partial<PlanInput> = {}) {
  const result = planCv({
    entries,
    requirements: [requirement("sales"), requirement("stock"), requirement("english", "nice")],
    matches: matches.map(match),
    overrides: [],
    country: "GB",
    layout: "classic",
    now: "2026-12-25",
    ...more,
  });
  expect(CvPlan.safeParse(result).success).toBe(true);
  const item = (id: string) => result.items.find(({ entryId }) => entryId === id)!;
  return { ...result, item };
}

it("never looks for a personal quality, and counts a duty like an extra", () => {
  const shop = job("shop", "2022-01", null, ["Sold a lot", "Trained staff", "Was humble"]);
  const requirements = [
    requirement("sales"),
    requirement("training", "duty"),
    requirement("demos", "duty"),
    requirement("humble", "trait"),
  ];
  const matches = ["training<shop.1", "sales<shop.0", "humble<shop.2"];
  const { item, unmetIds } = plan([shop], matches, { requirements });
  expect(item("shop").statementIds).toEqual(["shop.0", "shop.1", "shop.2"]);
  expect(item("shop").reason).toEqual({ kind: "PROVES", requirementIds: ["sales", "training"] });
  expect(unmetIds).toEqual(["demos"]);
});

it("counts what people say about themselves as evidence, but never as the best proof", () => {
  const about = {
    id: "about",
    entry: {
      details: { kind: "about" as const },
      sources,
      statements: ["Good with stock", "Speaks English"].map((text, n) => ({
        id: `about.${n}`,
        text,
        sources,
      })),
    },
  };
  const shop = job("shop", "2022-01", null, ["Counted stock"]);
  const { item, unmetIds } = plan(
    [about, shop],
    ["stock<about.0", "stock<shop.0", "english<about.1"],
  );
  expect(item("about")).toMatchObject({
    decision: "keep",
    reason: { kind: "ALWAYS" },
    statementIds: ["about.0", "about.1"],
  });
  expect(item("shop").reason).toEqual({ kind: "PROVES", requirementIds: ["stock"] });
  expect(unmetIds).toEqual(["sales"]);
});

describe("jobs", () => {
  it("keeps the best proof in full, with the most relevant statement first", () => {
    const shop = job("shop", "2022-01", null, ["Cleaned", "Sold a lot", "Counted stock"]);
    const { item, unmetIds, partlyIds } = plan([shop], ["sales<shop.1", "stock~shop.2"]);
    expect(item("shop")).toMatchObject({
      decision: "keep",
      reason: { kind: "PROVES", requirementIds: ["sales"] },
      statementIds: ["shop.1", "shop.2", "shop.0"],
    });
    expect(unmetIds).toEqual(["english"]);
    expect(partlyIds).toEqual(["stock"]);
  });

  it("shortens an older job that only repeats, and names the better one", () => {
    const now = job("now", "2022-01", null, ["Sold"]);
    const old = job("old", "2018-01", "2021-12", ["Sold too", "Swept"]);
    const { item } = plan([old, now], ["sales<now.0", "sales<old.0"]);
    expect(item("old")).toEqual({
      entryId: "old",
      decision: "shorten",
      reason: { kind: "REPEATED", requirementIds: ["sales"], byEntryId: "now" },
      statementIds: ["old.0"],
      leftOut: [{ statementId: "old.1", reason: "NO_MATCH" }],
    });
  });

  it("keeps an old job that is the only proof", () => {
    const { item } = plan(
      [job("now", "2015", null), job("ancient", "2008", "2012", ["Sold"])],
      ["sales<ancient.0"],
    );
    expect(item("ancient").reason).toEqual({ kind: "PROVES_OLD", requirementIds: ["sales"] });
  });

  it("drops what supports nothing when another job covers the time", () => {
    const main = job("main", "2018-01", null, ["Sold"]);
    const side = job("side", "2019-01", "2020-12", ["Walked dogs"]);
    expect(plan([main, side], ["sales<main.0"]).item("side")).toMatchObject({
      decision: "drop",
      reason: { kind: "NO_MATCH" },
      statementIds: [],
    });
  });

  it("keeps one line of an unrelated job that would leave a gap", () => {
    const entries = [
      job("now", "2021-01", null, ["Sold"]),
      job("between", "2019-01", "2020-12", ["Walked dogs"]),
      job("first", "2015-01", "2018-12", ["Counted stock"]),
    ];
    const { item } = plan(entries, ["sales<now.0", "stock<first.0"]);
    expect(item("between")).toMatchObject({
      decision: "shorten",
      reason: { kind: "GAP", months: 24 },
      statementIds: [],
    });
  });

  it("sees no gap where a client is left out of an employment that is shown", () => {
    const forClient = (id: string, start: string, end: string | null, lines: string[]) => {
      const made = job(id, start, end, lines);
      const details = { ...made.entry.details, title: "Tester", client: id };
      return { id, entry: { ...made.entry, details } };
    };
    const entries = [
      forClient("third", "2021-01", null, ["Sold"]),
      forClient("second", "2019-01", "2020-12", ["Walked dogs"]),
      forClient("first", "2015-01", "2018-12", ["Counted stock"]),
    ];
    const { item } = plan(entries, ["sales<third.0", "stock<first.0"]);
    expect(item("second")).toMatchObject({ decision: "drop", reason: { kind: "NO_MATCH" } });
  });

  it("keeps one line of a job between two others even if the user was studying then", () => {
    const entries = [
      job("now", "2021-01", null, ["Sold"]),
      job("between", "2019-01", "2020-12", ["Walked dogs"]),
      job("first", "2015-01", "2018-12", ["Counted stock"]),
      other("degree", {
        kind: "education",
        qualification: "BSc",
        institution: "UKIM",
        start: "2017",
        end: "2021",
      }),
    ];
    const { item } = plan(entries, ["sales<now.0", "stock<first.0"]);
    expect(item("between")).toMatchObject({ decision: "shorten", reason: { kind: "GAP" } });
  });

  it("sees no gap before the first job shown", () => {
    const early = [job("now", "2021-01", null, ["Sold"]), job("early", "2010", "2014")];
    expect(plan(early, ["sales<now.0"]).item("early").decision).toBe("drop");
  });

  it("always shows the latest job", () => {
    const entries = [
      job("now", "2024-01", null, ["Baked"]),
      job("before", "2019", "2023", ["Sold"]),
    ];
    expect(plan(entries, ["sales<before.0"]).item("now")).toMatchObject({
      decision: "shorten",
      reason: { kind: "RECENT" },
    });
  });
});

it("the user's choice beats the rules, and what is then missing shows", () => {
  const entries = [job("a", "2022-01", null, ["Sold"]), job("b", "2018-01", "2023-12", ["Baked"])];
  const { item, unmetIds } = plan(entries, ["sales<a.0"], {
    overrides: [
      { entryId: "a", decision: "drop" },
      { entryId: "b", decision: "keep" },
    ],
  });
  expect(item("a")).toMatchObject({ decision: "drop", reason: { kind: "USER" } });
  expect(item("b")).toMatchObject({ decision: "keep", statementIds: ["b.0"] });
  expect(unmetIds).toContain("sales");
});

it("ignores a match to something that isn't in the profile", () => {
  const { unmetIds } = plan([job("a", "2022", null, ["Sold"])], ["sales<ghost", "stock<a.9"]);
  expect(unmetIds).toEqual(["sales", "stock", "english"]);
});

it("lists relevant skills, a few others, and every language", () => {
  const skill = (name: string) => other(name, { kind: "skill", name });
  const names = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const entries = [...names.map(skill), other("mk", { kind: "language", name: "Macedonian" })];
  const { items, item } = plan(entries, ["sales<h"]);
  expect(items.filter(({ decision }) => decision === "keep")).toHaveLength(7);
  expect(item("h").reason.kind).toBe("PROVES");
  expect(item("g")).toMatchObject({ decision: "drop", reason: { kind: "NO_MATCH" } });
  expect(item("mk").reason.kind).toBe("ALWAYS");
});

describe("length", () => {
  const long = "Did something quite unrelated and took many words to say it, ".repeat(5);
  const entries = Array.from({ length: 9 }, (_, n) =>
    job(`j${n}`, `${2025 - n}-01`, `${2025 - n}-12`, ["Sold", long, long, long]),
  );
  const matches = entries.flatMap(({ id }) => [`sales<${id}.0`, `english~${id}.1`]);

  it("cuts weaker statements before any proof of a must-have", () => {
    const requirements = entries.map(({ id }) => requirement(id));
    const proofs = entries.map(({ id }) => `${id}<${id}.0`);
    const { items } = plan(entries, proofs, { requirements, country: "MK" });
    expect(items.every(({ entryId, statementIds }) => statementIds.includes(`${entryId}.0`))).toBe(
      true,
    );
    expect(items.flatMap(({ leftOut }) => leftOut).some((l) => l.reason === "NO_ROOM")).toBe(true);
  });

  it("keeps the heading of a job it has no room for, if leaving it out would open a gap", () => {
    // Eighteen half years of work. The first job alone proves `stock`, so it
    // stays, and room can only be made between it and the newest.
    const halves = Array.from({ length: 18 }, (_, n) => {
      const year = 2025 - Math.floor(n / 2);
      const [start, end] = n % 2 === 0 ? ["07", "12"] : ["01", "06"];
      return job(`h${n}`, `${year}-${start}`, `${year}-${end}`, ["Sold", long]);
    });
    const proofs = [...halves.map(({ id }) => `sales<${id}.0`), "stock<h17.1"];
    const { item } = plan(halves, proofs, { country: "MK" });
    expect(item("h17").decision).toBe("keep");
    const cut = halves.map(({ id }) => item(id)).filter(({ reason }) => reason.kind === "GAP");
    expect(cut.length).toBeGreaterThan(0);
    for (const one of cut) {
      expect(one).toMatchObject({ decision: "shorten", statementIds: [] });
      expect(one.leftOut.map(({ reason }) => reason)).toContain("NO_ROOM");
    }
    expect(halves.some(({ id }) => item(id).decision === "drop")).toBe(false);
  });

  it("allows one page in Macedonia for a short career and two for a long one", () => {
    expect(plan(entries, matches, { country: "MK" }).maxPages).toBe(1);
    const older = [...entries, job("old", "2010", "2014")];
    expect(plan(older, matches, { country: "MK" }).maxPages).toBe(2);
  });
});

describe("layouts", () => {
  const entries = [
    job("now", "2021-01", null, ["Sold", "Swept"]),
    job("side", "2022-01", "2022-12", ["Walked dogs"]),
  ];

  it("an academic CV lists everything in the user's order, with no limit", () => {
    const { items, item, maxPages } = plan(entries, ["sales<now.0"], { layout: "academic" });
    expect(maxPages).toBeNull();
    expect(items.every(({ decision }) => decision === "keep")).toBe(true);
    expect(item("now").statementIds).toEqual(["now.0", "now.1"]);
    expect(item("side").reason).toEqual({ kind: "COMPLETE" });
  });

  it("the user can still leave something out of an academic CV", () => {
    const overrides = [{ entryId: "side", decision: "drop" as const }];
    const { item } = plan(entries, [], { layout: "academic", overrides });
    expect(item("side")).toMatchObject({ decision: "drop", reason: { kind: "USER" } });
  });

  it("a technical CV stays on one page where two are allowed", () => {
    expect(plan(entries, [], { layout: "technical" }).maxPages).toBe(1);
    expect(plan(entries, [], { layout: "student" }).maxPages).toBe(2);
  });
});
