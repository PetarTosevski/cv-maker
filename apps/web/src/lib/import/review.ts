/** What the user decides about each entry found in their CV. */
import { isSameEntry } from "@cv/core";
import type { Entry, EntryDraft, ImportProposal } from "@cv/protocol";

export interface ReviewItem {
  /** Its place in the proposal. */
  index: number;
  draft: EntryDraft;
  keep: boolean;
  /** The profile has it already, so it starts unticked. */
  already: boolean;
}

export function startReview(proposal: ImportProposal, profile: Entry[]): ReviewItem[] {
  return proposal.entries.map(({ details, statements }, index) => {
    const already = profile.some((entry) => isSameEntry(entry.details, details));
    const draft = { details, statements: statements.map(({ text }) => text) };
    return { index, draft, keep: !already, already };
  });
}

export function changeItem(
  items: ReviewItem[],
  index: number,
  change: Partial<Pick<ReviewItem, "draft" | "keep">>,
): ReviewItem[] {
  return items.map((item) => (item.index === index ? { ...item, ...change } : item));
}

export function keptEntries(items: ReviewItem[]): { index: number; draft: EntryDraft }[] {
  return items.filter(({ keep }) => keep).map(({ index, draft }) => ({ index, draft }));
}
