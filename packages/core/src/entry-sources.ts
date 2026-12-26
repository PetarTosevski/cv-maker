/** Keeps the sources of a profile entry true when the user saves it. */
import type { Entry, EntryDetails, EntryDraft, Source, Statement } from "@cv/protocol";
import type { IdGenerator } from "./ports.ts";
import { answersOf } from "./statement-facts.ts";

const TYPED: readonly Source[] = [{ kind: "typed" }];

/**
 * The entry to store for what the user typed. Anything they left as it was
 * keeps its sources; anything new or changed is now their own statement, since
 * the CV passage it came from no longer says it. A line that was only reworded
 * keeps the user's answers about it.
 */
export function saveTypedEntry(draft: EntryDraft, previous: Entry | null, ids: IdGenerator): Entry {
  const kept = new Map(previous?.statements.map((statement) => [statement.text, statement]));
  return {
    details: draft.details,
    sources:
      previous !== null && sameDetails(previous.details, draft.details)
        ? previous.sources
        : [...TYPED],
    statements: [...new Set(draft.statements)].map((text, index) => {
      const same = kept.get(text);
      if (same !== undefined) return same;
      const before = previous?.statements[index];
      const isEdit = before && !draft.statements.includes(before.text) && isSameLine(before, text);
      return isEdit
        ? { id: before.id, text, sources: [...TYPED, ...answersOf(before)] }
        : { id: ids.next(), text, sources: [...TYPED] };
    }),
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

/** Whether at least half of the longer words are still there: reworded, not replaced. */
function isSameLine(before: Statement, text: string): boolean {
  const words = (value: string) => new Set(value.toLowerCase().match(/\p{L}{4,}/gu) ?? []);
  const old = words(before.text);
  const shared = [...words(text)].filter((word) => old.has(word)).length;
  return old.size > 0 && shared * 2 >= old.size;
}
