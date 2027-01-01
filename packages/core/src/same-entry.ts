import type { EntryDetails } from "@cv/protocol";
import { plain } from "./plain-text.ts";

/** Whether two entries are about the same thing, so importing twice adds it once. */
export function isSameEntry(a: EntryDetails, b: EntryDetails): boolean {
  return identity(a) === identity(b);
}

function identity(details: EntryDetails): string {
  const parts = (...texts: (string | undefined)[]) =>
    [details.kind, ...texts.map((text) => plain(text ?? ""))].join("|");
  switch (details.kind) {
    case "about":
      return parts();
    case "job":
      return parts(details.title, details.employer, details.client, details.start?.slice(0, 4));
    case "education":
      return parts(details.qualification, details.institution);
    case "project":
    case "skill":
    case "language":
    case "certification":
    case "publication":
      return parts(details.name);
  }
}
