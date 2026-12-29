/** The texts of a CV the user can settle or change, in the order they are read. */
import type { Entry, ProfileSnapshot, WordedText, Wording } from "@cv/protocol";
import type { CvDocument } from "./cv-document.ts";
import { headingOf } from "./heading.ts";

type Part =
  | { kind: "summary" }
  | { kind: "statement"; id: string }
  | { kind: "heading"; id: string; field: "title" | "place" | "location" | "context" };

export interface WordedPart {
  key: string;
  part: Part;
  worded: WordedText;
  /** What the profile says, if this text comes from one place in it. */
  own: string | undefined;
  /**
   * Whether the CV can do without it. Such a text is taken out, not put back:
   * the profile has no words short enough to stand in its place.
   */
  removes: boolean;
}

/** The kinds of entry that can say who the employer or client is, or what the project is. */
export function hasSetting(entry: Entry): boolean {
  return entry.details.kind === "job" || entry.details.kind === "project";
}

/** The line about the setting of an entry, as a text that can be written or changed. */
export function contextPart(id: string, entry: Entry, worded?: WordedText): WordedPart {
  const own = "context" in entry.details ? entry.details.context : undefined;
  return {
    key: `${id}.context`,
    part: { kind: "heading", id, field: "context" },
    worded: worded ?? { text: "", status: "own" },
    own,
    removes: true,
  };
}

export function wordedParts(
  wording: Wording,
  snapshot: ProfileSnapshot,
  document: CvDocument,
): WordedPart[] {
  const parts: WordedPart[] = [];
  const statements = new Map(wording.statements.map(({ id, worded }) => [id, worded]));
  const headings = new Map(wording.headings.map((heading) => [heading.id, heading]));

  const addHeading = (id: string, own: Partial<Record<"title" | "place" | "location", string>>) => {
    for (const field of ["title", "place", "location"] as const) {
      const worded = headings.get(id)?.[field];
      if (!worded) continue;
      const part = { kind: "heading" as const, id, field };
      parts.push({ key: `${id}.${field}`, part, worded, own: own[field], removes: false });
    }
  };

  const { contact } = snapshot;
  if (contact) {
    const { fullName: title, headline: place, location } = contact;
    addHeading("contact", { title, ...(place && { place }), ...(location && { location }) });
  }
  if (wording.summary) {
    const part = { kind: "summary" as const };
    parts.push({ key: "summary", part, worded: wording.summary, own: undefined, removes: true });
  }
  for (const item of document.sections.flatMap((section) => section.items)) {
    const entry = snapshot.entries.find(({ id }) => id === item.id)?.entry;
    if (!entry) continue;
    addHeading(item.id, headingOf(entry));
    // Only a line that is printed: a shortened entry has no room for it.
    const context = headings.get(item.id)?.context;
    if (context && item.context !== "") parts.push(contextPart(item.id, entry, context));
    for (const { id } of item.statements) {
      const worded = statements.get(id);
      const own = entry.statements.find((statement) => statement.id === id)?.text;
      if (worded) {
        parts.push({ key: id, part: { kind: "statement", id }, worded, own, removes: false });
      }
    }
  }
  return parts;
}
