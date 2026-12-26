/** The finished CV as plain content. The preview and every export show this same document. */
import type { CvLayout, Entry, EntryKind, WordedHeading } from "@cv/protocol";
import { CONTACT } from "./check-wording.ts";
import { CV_LABELS, type CvLabels } from "./cv-labels.ts";
import { compareEntries } from "./entry-order.ts";
import { headingOf } from "./heading.ts";
import type { CvParts } from "./writing-task.ts";

export interface CvItem {
  id: string;
  title: string;
  /** Employer or school, and where. */
  place: string;
  dates: string;
  statements: { id: string; text: string }[];
}

export interface CvSection {
  kind: EntryKind;
  title: string;
  /** Skills and languages are short enough to share lines. */
  inline: boolean;
  items: CvItem[];
}

export interface CvDocument {
  name: string;
  headline: string;
  contact: string[];
  summary: { title: string; text: string } | null;
  sections: CvSection[];
}

/** The order of the sections in each layout. To add a layout, add its row. */
const LAYOUTS: Record<CvLayout, readonly EntryKind[]> = {
  classic: ["job", "education", "project", "certification", "skill", "language"],
  hybrid: ["skill", "job", "project", "education", "certification", "language"],
};
const INLINE: readonly EntryKind[] = ["skill", "language"];

export function buildCv({
  plan,
  snapshot,
  language,
  wording,
  layout,
}: Omit<CvParts, "style">): CvDocument {
  const labels = CV_LABELS[language];
  const headings = new Map(wording?.headings.map((item) => [item.id, item]));
  const texts = new Map(wording?.statements.map(({ id, worded }) => [id, worded.text]));
  const decided = new Map(plan.items.map((item) => [item.entryId, item]));

  const itemOf = (id: string, entry: Entry): CvItem => {
    const { title, place, location } = named(headings.get(id), headingOf(entry));
    const own = new Map(entry.statements.map((statement) => [statement.id, statement.text]));
    return {
      id,
      title: withLevel(title, entry.details, labels),
      place: [place, location].filter(Boolean).join(", "),
      dates: datesOf(entry.details, labels),
      statements: (decided.get(id)?.statementIds ?? []).flatMap((statementId) => {
        const text = texts.get(statementId) ?? own.get(statementId);
        return text === undefined ? [] : [{ id: statementId, text }];
      }),
    };
  };

  const shown = snapshot.entries
    .filter(({ id }) => (decided.get(id)?.decision ?? "drop") !== "drop")
    .sort((a, b) => compareEntries(a.entry.details, b.entry.details));
  const { contact } = snapshot;
  const top =
    contact &&
    named(headings.get(CONTACT), {
      title: contact.fullName,
      ...(contact.headline && { place: contact.headline }),
      ...(contact.location && { location: contact.location }),
    });
  return {
    name: top?.title ?? "",
    headline: top?.place ?? "",
    contact: [contact?.email, contact?.phone, top?.location, contact?.link].filter(
      (line) => line !== undefined && line !== "",
    ) as string[],
    summary: wording?.summary ? { title: labels.summary, text: wording.summary.text } : null,
    sections: LAYOUTS[layout].flatMap((kind) => {
      const items = shown
        .filter(({ entry }) => entry.details.kind === kind)
        .map(({ id, entry }) => itemOf(id, entry));
      const inline = INLINE.includes(kind);
      return items.length === 0 ? [] : [{ kind, title: labels.sections[kind], inline, items }];
    }),
  };
}

function named(
  worded: WordedHeading | undefined,
  own: { title: string; place?: string; location?: string },
) {
  return {
    title: worded?.title.text ?? own.title,
    place: worded?.place?.text ?? own.place,
    location: worded?.location?.text ?? own.location,
  };
}

function withLevel(title: string, details: Entry["details"], labels: CvLabels): string {
  if (details.kind !== "language" || details.level === undefined) return title;
  return `${title} (${details.level === "native" ? labels.native : details.level})`;
}

function datesOf(details: Entry["details"], labels: CvLabels): string {
  const write = (date: string | undefined) => date?.split("-").reverse().join("/");
  if (details.kind === "certification") return write(details.date) ?? "";
  if (!("start" in details)) return "";
  const end = details.current ? labels.present : write(details.end);
  return [write(details.start), end].filter(Boolean).join(" – ");
}
