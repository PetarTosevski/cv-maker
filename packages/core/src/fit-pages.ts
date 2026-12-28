import type { Entry, PlanItem } from "@cv/protocol";
import { estimatePages } from "./cv-length.ts";

/**
 * Trims a plan to the number of pages: first the statements that prove no
 * must-have, oldest entries first, then whole entries another one repeats.
 */
export function fitPages(
  items: PlanItem[],
  entries: { id: string; entry: Entry }[],
  provesMust: (statementId: string) => boolean,
  maxPages: number,
): PlanItem[] {
  const byId = new Map(entries.map(({ id, entry }) => [id, entry]));
  let plan = items;
  const tooLong = () =>
    estimatePages(
      plan.flatMap(({ entryId, decision, statementIds }) => {
        const entry = byId.get(entryId);
        return entry && decision !== "drop" ? [{ entry, statementIds }] : [];
      }),
    ) > maxPages;
  const change = (entryId: string, edit: (item: PlanItem) => PlanItem) => {
    plan = plan.map((item) => (item.entryId === entryId ? edit(item) : item));
  };
  // What the user chose is theirs, even if it makes the CV longer.
  // Nor is there anything to gain from cutting what is never printed.
  const oldestFirst = [...items]
    .reverse()
    .filter(
      ({ entryId, reason }) =>
        reason.kind !== "USER" && byId.get(entryId)?.details.kind !== "about",
    );

  for (const { entryId, statementIds } of oldestFirst) {
    for (const statementId of [...statementIds].reverse()) {
      if (!tooLong()) return plan;
      if (provesMust(statementId)) continue;
      change(entryId, (item) => ({
        ...item,
        statementIds: item.statementIds.filter((id) => id !== statementId),
        leftOut: [...item.leftOut, { statementId, reason: "NO_ROOM" }],
      }));
    }
  }
  for (const { entryId, reason } of oldestFirst) {
    if (!tooLong()) return plan;
    if (reason.kind !== "REPEATED" && reason.kind !== "ROOM") continue;
    change(entryId, (item) => ({
      ...item,
      decision: "drop",
      reason: { kind: "NO_ROOM", pages: maxPages },
      statementIds: [],
      leftOut: [
        ...item.leftOut,
        ...item.statementIds.map((id) => ({ statementId: id, reason: "NO_ROOM" as const })),
      ],
    }));
  }
  return plan;
}
