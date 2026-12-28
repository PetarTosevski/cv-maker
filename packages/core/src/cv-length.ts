/** A rough estimate of how much of a page things take. The export measures it exactly. */
import type { Entry } from "@cv/protocol";

const LETTERS_PER_LINE = 90;
const LINES_PER_PAGE = 48;
/** Name, contact line and the summary under them. */
const TOP = 9;
const SECTION = 2;

export interface Shown {
  entry: Entry;
  statementIds: readonly string[];
}

function linesOf(text: string): number {
  return Math.max(1, Math.ceil(text.length / LETTERS_PER_LINE));
}

export function estimatePages(shown: Shown[]): number {
  const kinds = new Set(shown.map(({ entry }) => entry.details.kind));
  kinds.delete("about");
  let lines = TOP + SECTION * kinds.size;
  let inline = 0;
  for (const { entry, statementIds } of shown) {
    const { details } = entry;
    // What the user says about themselves is never printed.
    if (details.kind === "about") continue;
    // Skills and languages share lines, separated by commas.
    if (details.kind === "skill" || details.kind === "language") inline += details.name.length + 6;
    else lines += details.kind === "certification" ? 1 : 2;
    if ("context" in details && details.context !== undefined) lines += 1;
    for (const { id, text } of entry.statements)
      if (statementIds.includes(id)) lines += linesOf(text);
  }
  return (lines + Math.ceil(inline / LETTERS_PER_LINE)) / LINES_PER_PAGE;
}
