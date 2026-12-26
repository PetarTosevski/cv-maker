import { describe, expect, it } from "vitest";
import { ContactDraft, Entry, EntryDraft, isFieldProblem } from "./index.ts";

const job = { kind: "job", title: "Developer", employer: "Acme" };

/** The problems found, as `path: code`. */
function problems(details: object, statements: string[] = []): string[] {
  const result = EntryDraft.safeParse({ details, statements });
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

describe("EntryDraft", () => {
  it("accepts each kind with only what it needs", () => {
    for (const details of [
      job,
      { kind: "education", qualification: "BSc", institution: "UKIM" },
      { kind: "project", name: "CV Maker" },
      { kind: "skill", name: "TypeScript" },
      { kind: "language", name: "Македонски", level: "native" },
      { kind: "certification", name: "First Aid" },
    ]) {
      expect(problems(details), details.kind).toEqual([]);
    }
  });

  it("names the field and the reason", () => {
    expect(problems({ kind: "education", institution: "  " })).toEqual([
      "details.qualification: REQUIRED",
      "details.institution: REQUIRED",
    ]);
    expect(problems({ ...job, start: "2021-13" })).toEqual(["details.start: DATE_INVALID"]);
    expect(problems({ kind: "project", name: "X", link: "javascript:alert(1)" })).toEqual([
      "details.link: LINK_INVALID",
    ]);
  });

  it("refuses an end before the start, but not a year that may still fit", () => {
    expect(problems({ ...job, start: "2021-05", end: "2021-03" })).toEqual([
      "details.end: END_BEFORE_START",
    ]);
    expect(problems({ ...job, start: "2021-05", end: "2021" })).toEqual([]);
  });

  it("uses only codes the app can translate", () => {
    const result = EntryDraft.safeParse({
      details: { kind: "job", title: "x".repeat(201), start: "soon" },
      statements: Array.from({ length: 41 }, () => "x"),
    });
    expect(result.error?.issues.length).toBeGreaterThan(2);
    expect(result.error?.issues.filter((i) => !isFieldProblem(i.message))).toEqual([]);
  });
});

it("a stored fact without a source is refused", () => {
  const sources = [{ kind: "typed" }];
  const statement = { id: "s1", text: "Led a team", sources };
  expect(Entry.safeParse({ details: job, sources, statements: [statement] }).success).toBe(true);
  expect(Entry.safeParse({ details: job, sources: [], statements: [] }).success).toBe(false);
  const unsourced = { ...statement, sources: [] };
  expect(Entry.safeParse({ details: job, sources, statements: [unsourced] }).success).toBe(false);
});

it("contact details need only a name", () => {
  expect(ContactDraft.safeParse({ fullName: "Ana" }).success).toBe(true);
  const born = (birthDate: string) =>
    ContactDraft.safeParse({ fullName: "Ana", birthDate }).success;
  expect([born("1990-02-28"), born("1990-02-30"), born("12.03.1990")]).toEqual([
    true,
    false,
    false,
  ]);
  const result = ContactDraft.safeParse({ email: "ana" });
  expect(result.error?.issues.map((i) => i.message)).toEqual(["REQUIRED", "EMAIL_INVALID"]);
});
