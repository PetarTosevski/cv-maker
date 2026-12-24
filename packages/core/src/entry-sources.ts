/** Keeps the sources of a profile entry true when the user saves it. */
import type { Entry, EntryDetails, EntryDraft, Source } from "@cv/protocol";
import type { IdGenerator } from "./ports.ts";

const TYPED: readonly Source[] = [{ kind: "typed" }];

/**
 * The entry to store for what the user typed. Anything they left as it was
 * keeps its sources; anything new or changed is now their own statement, since
 * the CV passage it came from no longer says it.
 */
export function saveTypedEntry(draft: EntryDraft, previous: Entry | null, ids: IdGenerator): Entry {
  const kept = new Map(previous?.statements.map((statement) => [statement.text, statement]));
  return {
    details: draft.details,
    sources:
      previous !== null && sameDetails(previous.details, draft.details)
        ? previous.sources
        : [...TYPED],
    statements: [...new Set(draft.statements)].map(
      (text) => kept.get(text) ?? { id: ids.next(), text, sources: [...TYPED] },
    ),
  };
}

function sameDetails(a: EntryDetails, b: EntryDetails): boolean {
  const filled = (details: EntryDetails) =>
    JSON.stringify(
      Object.entries(details)
        .filter(([, value]) => value !== undefined)
        .sort(([x], [y]) => x.localeCompare(y)),
    );
  return filled(a) === filled(b);
}
