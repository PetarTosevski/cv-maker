import type { EntryDetails } from "@cv/protocol";

/** Newest first: what is still going on, then by end, then by start; undated last. */
export function compareEntries(a: EntryDetails, b: EntryDetails): number {
  const [endA, startA] = sortKeys(a);
  const [endB, startB] = sortKeys(b);
  return endB.localeCompare(endA) || startB.localeCompare(startA);
}

function sortKeys(details: EntryDetails): [end: string, start: string] {
  if (details.kind === "certification" || details.kind === "publication")
    return [details.date ?? "", ""];
  if (details.kind === "skill" || details.kind === "language" || details.kind === "about")
    return ["", ""];
  const start = details.start ?? "";
  return [details.current ? "9999" : (details.end ?? start), start];
}
