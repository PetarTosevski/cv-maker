/** The finished CV as plain content. The preview and every export show this same document. */
import type { Entry, EntryKind, WordedHeading } from "@cv/protocol";
import { CONTACT } from "./check-wording.ts";
import { COUNTRY_RULES } from "./country-rules.ts";
import { CV_LABELS, type CvLabels } from "./cv-labels.ts";
import { CV_LAYOUTS } from "./cv-layouts.ts";
import { compareEntries } from "./entry-order.ts";
import { allowedExtras, writeDay } from "./extras.ts";
import { headingOf } from "./heading.ts";
import { linkLabel, shortLink } from "./link-label.ts";
import type { CvParts } from "./writing-task.ts";

export interface CvItem {
  id: string;
  title: string;
  /** Employer or school, and where. */
  place: string;
  /** One line on who the employer or client is, or what the project is. Empty if not known. */
  context: string;
  dates: string;
  statements: { id: string; text: string }[];
}

export interface CvSection {
  kind: Exclude<EntryKind, "about">;
  title: string;
  /** Skills and languages are short enough to share lines. */
  inline: boolean;
  items: CvItem[];
}

export interface CvDocument {
  name: string;
  headline: string;
  contact: { label: string; value: string }[];
  /** Whether the contact details stand under each other with their labels. */
  contactAsList: boolean;
  summary: { title: string; text: string } | null;
  sections: CvSection[];
  /** Whether the photo belongs on it. The picture itself is never part of the document. */
  photo: boolean;
  /** The line about personal data at the very end. */
  privacyLine: string | null;
}

const INLINE: readonly EntryKind[] = ["skill", "language"];

export function buildCv({
  plan,
  snapshot,
  language,
  wording,
  layout,
  country,
  extras,
}: Omit<CvParts, "style">): CvDocument {
  const labels = CV_LABELS[language];
  const shows = allowedExtras(extras, country);
  const birthDate = shows.birthDate ? snapshot.contact?.birthDate : undefined;
  const headings = new Map(wording?.headings.map((item) => [item.id, item]));
  const texts = new Map(wording?.statements.map(({ id, worded }) => [id, worded.text]));
  const decided = new Map(plan.items.map((item) => [item.entryId, item]));

  const contactAsList = CV_LAYOUTS[layout].contact === "list";
  // On one line with the rest, a bare date would not say what it is.
  const bornOn = (day: string) =>
    (contactAsList ? "" : `${labels.contact.birthDate}: `) + writeDay(day, language);

  const itemOf = (id: string, entry: Entry): CvItem => {
    const { title, place, location } = named(headings.get(id), headingOf(entry));
    const own = new Map(entry.statements.map((statement) => [statement.id, statement.text]));
    return {
      id,
      title: withLevel(title, entry.details, labels),
      place: [place, location, linkOf(entry.details)].filter(Boolean).join(", "),
      // A shortened entry is one line, so it has no room to describe its setting.
      context: decided.get(id)?.decision === "keep" ? (headings.get(id)?.context?.text ?? "") : "",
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
    contact: [
      { label: labels.contact.email, value: contact?.email ?? "" },
      { label: labels.contact.phone, value: contact?.phone ?? "" },
      { label: labels.contact.location, value: top?.location ?? "" },
      ...[contact?.link, contact?.link2].map((link = "") => ({
        label: linkLabel(link, labels.contact.link),
        value: shortLink(link),
      })),
      { label: labels.contact.birthDate, value: birthDate ? bornOn(birthDate) : "" },
    ].filter(({ value }) => value !== ""),
    photo: shows.photo,
    privacyLine: shows.privacyLine ? (COUNTRY_RULES[country].privacyLine ?? null) : null,
    contactAsList,
    summary: wording?.summary ? { title: labels.summary, text: wording.summary.text } : null,
    sections: CV_LAYOUTS[layout].sections.flatMap((kind) => {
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

/** Where a project can be seen. */
function linkOf(details: Entry["details"]): string | undefined {
  return details.kind === "project" && details.link ? shortLink(details.link) : undefined;
}

function withLevel(title: string, details: Entry["details"], labels: CvLabels): string {
  if (details.kind !== "language" || details.level === undefined) return title;
  return `${title} (${details.level === "native" ? labels.native : details.level})`;
}

function datesOf(details: Entry["details"], labels: CvLabels): string {
  const write = (date: string | undefined) => date?.split("-").reverse().join("/");
  if (details.kind === "certification" || details.kind === "publication") {
    return write(details.date) ?? "";
  }
  if (!("start" in details)) return "";
  const end = details.current ? labels.present : write(details.end);
  return [write(details.start), end].filter(Boolean).join(" – ");
}
