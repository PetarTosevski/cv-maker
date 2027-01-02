/** Sums up how far a CV shows what a job asks for, by fixed rules. */
import type { CvPlan, FitLevel, JobFit, Requirement } from "@cv/protocol";

/** What a must-have counts for beside anything else, as when the CV is planned. */
const MUST = 3;
const PARTLY = 0.5;
/** The least share of what is asked for, for each level. */
const STRONG = 0.8;
const GOOD = 0.55;
const PARTIAL = 0.3;

/** Null when the job asks for nothing that a CV can show. */
export function jobFit(
  requirements: Requirement[],
  { unmetIds, partlyIds }: Pick<CvPlan, "unmetIds" | "partlyIds">,
): JobFit | null {
  const must = { shown: 0, partly: 0, total: 0 };
  const other = { shown: 0, partly: 0, total: 0 };
  let assumed = false;
  for (const { id, importance, basis } of requirements) {
    if (importance === "trait") continue;
    const group = importance === "must" ? must : other;
    group.total += 1;
    if (partlyIds.includes(id)) group.partly += 1;
    else if (!unmetIds.includes(id)) group.shown += 1;
    assumed ||= basis === "assumed";
  }
  const all = must.total * MUST + other.total;
  if (all === 0) return null;
  const points = (group: typeof must) => group.shown + group.partly * PARTLY;
  const share = (points(must) * MUST + points(other)) / all;
  const missesMust = must.shown + must.partly < must.total;
  return { level: levelOf(share, missesMust), must, other, assumed };
}

/** Something they insist on and the CV lacks can't be made up for by extras. */
function levelOf(share: number, missesMust: boolean): FitLevel {
  if (share >= STRONG && !missesMust) return "strong";
  if (share >= GOOD) return "good";
  return share >= PARTIAL ? "partial" : "weak";
}
