/** The texts of a CV the user can settle or change, in the order they are read. */
import type { ProfileSnapshot, WordedText, Wording } from "@cv/protocol";
import type { CvDocument } from "./cv-document.ts";
import { headingOf } from "./heading.ts";

type Part =
  | { kind: "summary" }
  | { kind: "statement"; id: string }
  | { kind: "heading"; id: string; field: "title" | "place" | "location" };

export interface WordedPart {
  key: string;
  part: Part;
  worded: WordedText;
  /** What the profile says, if this text comes from one place in it. */
  own: string | undefined;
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
      parts.push({ key: `${id}.${field}`, part, worded, own: own[field] });
    }
  };

  const { contact } = snapshot;
  if (contact) {
    const { fullName: title, headline: place, location } = contact;
    addHeading("contact", { title, ...(place && { place }), ...(location && { location }) });
  }
  if (wording.summary) {
    const part = { kind: "summary" as const };
    parts.push({ key: "summary", part, worded: wording.summary, own: undefined });
  }
  for (const item of document.sections.flatMap((section) => section.items)) {
    const entry = snapshot.entries.find(({ id }) => id === item.id)?.entry;
    if (!entry) continue;
    addHeading(item.id, headingOf(entry));
    for (const { id } of item.statements) {
      const worded = statements.get(id);
      const own = entry.statements.find((statement) => statement.id === id)?.text;
      if (worded) parts.push({ key: id, part: { kind: "statement", id }, worded, own });
    }
  }
  return parts;
}
