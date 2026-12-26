/** What a stored CV means: its plan, its settings and the finished document. */
import { buildCv, NO_EXTRAS, planCv, type CvDocument } from "@cv/core";
import type { CvExtras, CvLayout, CvPlan, Wording, WritingStyle } from "@cv/protocol";
import type { Doc } from "../_generated/dataModel";

export function planOf(row: Doc<"tailoredCvs">): CvPlan | null {
  if (row.matches === null) return null;
  return planCv({
    entries: row.snapshot.entries,
    requirements: row.brief.requirements,
    matches: row.matches,
    overrides: row.overrides,
    country: row.country,
    layout: layoutOf(row),
    now: row.madeOn,
  });
}

export function layoutOf({ layout }: Doc<"tailoredCvs">): CvLayout {
  return layout ?? "classic";
}

export function extrasOf({ extras }: Doc<"tailoredCvs">): CvExtras {
  return extras ?? NO_EXTRAS;
}

export function styleOf({ style }: Doc<"tailoredCvs">): WritingStyle {
  return style ?? "auto";
}

export function partsOf(row: Doc<"tailoredCvs">) {
  const { snapshot, brief, cvLanguage, wording } = row;
  return { snapshot, brief, language: cvLanguage, wording, style: styleOf(row) };
}

export function documentOf(row: Doc<"tailoredCvs">, plan: CvPlan, wording: Wording): CvDocument {
  return buildCv({
    ...partsOf(row),
    plan,
    wording,
    layout: layoutOf(row),
    country: row.country,
    extras: extrasOf(row),
  });
}
