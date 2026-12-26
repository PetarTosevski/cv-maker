import type { CvDocument } from "@cv/core";

/** The contact details as they stand under the name: together, or one per line with its label. */
export function contactLines({ contact, contactAsList }: CvDocument): string[] {
  if (contactAsList) return contact.map(({ label, value }) => `${label}: ${value}`);
  return contact.length === 0 ? [] : [contact.map(({ value }) => value).join(" | ")];
}
