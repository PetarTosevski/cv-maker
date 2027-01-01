/** The texts of a CV the user can settle or change, in the order they are read. */
import type { Entry, ProfileSnapshot, WordedText, Wording } from "@cv/protocol";
import type { CvDocument, CvItem, CvPart } from "./cv-document.ts";
import { headingOf } from "./heading.ts";

type Part =
  | { kind: "summary" }
  | { kind: "statement"; id: string }
  | {
      kind: "heading";
      id: string;
      field: "title" | "place" | "location" | "client" | "context";
    };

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

  type Name = "title" | "place" | "location" | "client";
  const addHeading = (id: string, own: Partial<Record<Name, string>>, fields: readonly Name[]) => {
    for (const field of fields) {
      const worded = headings.get(id)?.[field];
      if (!worded) continue;
      const part = { kind: "heading" as const, id, field };
      parts.push({ key: `${id}.${field}`, part, worded, own: own[field], removes: false });
    }
  };
  const entryOf = (entryId: string) => snapshot.entries.find(({ id }) => id === entryId)?.entry;
  /** What stands under a heading: the line about the setting, then what was done. */
  const addBody = (entry: Entry, { id, context, statements: shown }: CvItem | CvPart) => {
    // Only a line that is printed: a shortened entry has no room for it.
    const line = headings.get(id)?.context;
    if (line && context !== "") parts.push(contextPart(id, entry, line));
    for (const statement of shown) {
      const worded = statements.get(statement.id);
      const own = entry.statements.find(({ id }) => id === statement.id)?.text;
      if (worded) {
        const part = { kind: "statement" as const, id: statement.id };
        parts.push({ key: statement.id, part, worded, own, removes: false });
      }
    }
  };
  const PLACE = ["title", "place", "location"] as const;

  const { contact } = snapshot;
  if (contact) {
    const { fullName: title, headline: place, location } = contact;
    addHeading("contact", { title, ...(place && { place }), ...(location && { location }) }, PLACE);
  }
  if (wording.summary) {
    const part = { kind: "summary" as const };
    parts.push({ key: "summary", part, worded: wording.summary, own: undefined, removes: true });
  }
  for (const item of document.sections.flatMap((section) => section.items)) {
    const entry = entryOf(item.id);
    if (!entry) continue;
    addHeading(item.id, headingOf(entry), PLACE);
    addBody(entry, item);
    for (const part of item.parts) {
      const under = entryOf(part.id);
      if (!under) continue;
      addHeading(part.id, headingOf(under), ["client"]);
      addBody(under, part);
    }
  }
  return parts;
}
