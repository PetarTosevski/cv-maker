/** Works out what still has to be written, and joins what was written before with what is new. */
import type {
  CvLanguage,
  CvLayout,
  CvPlan,
  ProfileSnapshot,
  TargetBrief,
  Wording,
  WritingStyle,
  CvExtras,
  TargetCountry,
} from "@cv/protocol";
import { CONTACT } from "./check-wording.ts";
import type { WritingTask } from "./wording-ports.ts";

export interface CvParts {
  plan: CvPlan;
  snapshot: ProfileSnapshot;
  brief: TargetBrief;
  language: CvLanguage;
  wording: Wording | null;
  layout: CvLayout;
  style: WritingStyle;
  country: TargetCountry;
  extras: CvExtras;
}

/** Null when everything the plan shows has its wording. */
export function missingWriting(
  parts: Omit<CvParts, "layout" | "country" | "extras">,
): WritingTask | null {
  const { plan, snapshot, brief, language, wording, style } = parts;
  const hasHeading = new Set(wording?.headings.map(({ id }) => id));
  const hasStatement = new Set(wording?.statements.map(({ id }) => id));
  const shown = new Map(
    plan.items
      .filter(({ decision }) => decision !== "drop")
      .map(({ entryId, statementIds }) => [entryId, new Set(statementIds)]),
  );
  const entries = snapshot.entries.flatMap(({ id, entry }) => {
    const wanted = shown.get(id);
    if (wanted === undefined) return [];
    const statements = entry.statements.filter((s) => wanted.has(s.id) && !hasStatement.has(s.id));
    if (hasHeading.has(id) && statements.length === 0) return [];
    return [{ id, entry: { ...entry, statements } }];
  });
  const contact = hasHeading.has(CONTACT) ? null : snapshot.contact;
  const summary = wording === null;
  if (entries.length === 0 && contact === null && !summary) return null;
  return { language, brief, entries, contact, summary, style };
}

/** Adds new wording. What was there stays: the user may have changed or confirmed it. */
export function mergeWording(before: Wording | null, added: Wording): Wording {
  if (before === null) return added;
  const headings = new Set(before.headings.map(({ id }) => id));
  const statements = new Set(before.statements.map(({ id }) => id));
  return {
    summary: before.summary,
    headings: [...before.headings, ...added.headings.filter(({ id }) => !headings.has(id))],
    statements: [...before.statements, ...added.statements.filter(({ id }) => !statements.has(id))],
  };
}

/** The wording that stays when the lines are written again: what the user wrote or confirmed. */
export function keepSettled(wording: Wording): Wording {
  return {
    ...wording,
    statements: wording.statements.filter(
      ({ worded }) => worded.status === "own" || worded.status === "confirmed",
    ),
  };
}
