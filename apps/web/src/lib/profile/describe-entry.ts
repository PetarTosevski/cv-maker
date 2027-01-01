import type { EntryDetails } from "@cv/protocol";
import { writeDate } from "./date-text";

export interface EntrySummary {
  name: string;
  /** Where: the employer, school, issuer or link. */
  place: string[];
  dates: string;
}

/** The few words that identify an entry in a list. */
export function describeEntry(
  details: EntryDetails,
  { present, about }: { present: string; about: string },
): EntrySummary {
  const filled = (...texts: (string | undefined)[]) => texts.filter((text) => text !== undefined);
  switch (details.kind) {
    case "about":
      return { name: about, place: [], dates: "" };
    case "job":
      return {
        name: details.title,
        place: filled(details.employer, details.client, details.location),
        dates: period(details, present),
      };
    case "education":
      return {
        name: details.qualification,
        place: filled(details.institution, details.location),
        dates: period(details, present),
      };
    case "project":
      return {
        name: details.name,
        place: filled(details.link),
        dates: period(details, present),
      };
    case "certification":
      return {
        name: details.name,
        place: filled(details.issuer),
        dates: details.date === undefined ? "" : writeDate(details.date),
      };
    case "publication":
      return {
        name: details.name,
        place: filled(details.venue, details.link),
        dates: details.date === undefined ? "" : writeDate(details.date),
      };
    case "skill":
    case "language":
      return { name: details.name, place: [], dates: "" };
  }
}

function period(
  { start, end, current }: { start?: string; end?: string; current?: boolean },
  present: string,
): string {
  const from = start === undefined ? "" : writeDate(start);
  const to = current ? present : end === undefined ? "" : writeDate(end);
  return [from, to].filter(Boolean).join(" – ");
}
