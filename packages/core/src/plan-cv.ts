/**
 * Decides what goes into a CV for one job and why. The AI only says which
 * experience supports which requirement; everything after that is these rules,
 * so the same facts always give the same CV and every reason is true.
 */
import type {
  CvLayout,
  CvPlan,
  Decision,
  Entry,
  Match,
  Overrides,
  PlanItem,
  Reason,
  Requirement,
  TargetCountry,
} from "@cv/protocol";
import { COUNTRY_RULES } from "./country-rules.ts";
import { CV_LAYOUTS } from "./cv-layouts.ts";
import { fitPages } from "./fit-pages.ts";
import { compareEntries } from "./entry-order.ts";
import { employments } from "./employments.ts";
import { longestUncovered, month, periodOf, WORRYING_GAP, type Period } from "./timeline.ts";

export interface PlanInput {
  entries: { id: string; entry: Entry }[];
  requirements: Requirement[];
  matches: Match[];
  overrides: Overrides;
  country: TargetCountry;
  layout: CvLayout;
  /** Today, as an ISO date. */
  now: string;
}

type Item = PlanInput["entries"][number];

const OLD_AFTER = 10 * 12;
/** The most statements, by what was decided. */
const LIMIT = { proves: 5, partly: 3, repeated: 1, recent: 2 };
/** An entry worth keeping shows at least this many, even if some support nothing. */
const ENOUGH = 3;
const FEW_SKILLS = 6;

export function planCv(input: PlanInput): CvPlan {
  const { entries, requirements, now } = input;
  const layout = CV_LAYOUTS[input.layout];
  const evidence = new Evidence(entries, requirements, input.matches);
  const sorted = [...entries].sort((a, b) => compareEntries(a.entry.details, b.entry.details));
  const chosen = new Map(input.overrides.map(({ entryId, decision }) => [entryId, decision]));

  const items = new Map<string, PlanItem>();
  for (const item of sorted) {
    const decision = chosen.get(item.id);
    if (item.entry.details.kind === "about") {
      items.set(item.id, inFull(item, evidence, { kind: "ALWAYS" }));
      continue;
    }
    items.set(
      item.id,
      decision !== undefined
        ? byUser(item, decision, evidence, layout.complete)
        : layout.complete
          ? inFull(item, evidence)
          : decide(item, evidence, now),
    );
  }
  if (layout.complete) {
    const all = sorted.flatMap(({ id }) => items.get(id) ?? []);
    return { items: all, ...evidence.missingFrom(all), maxPages: null };
  }
  keepLatestJob(sorted, items);
  closeGaps(sorted, items, now);
  addSkills(sorted, items);

  const years = yearsOfWork(entries, now);
  const maxPages = Math.min(
    COUNTRY_RULES[input.country].maxPages(years),
    layout.maxPages ?? Infinity,
  );
  const fitted = fitPages(
    sorted.flatMap(({ id }) => items.get(id) ?? []),
    entries,
    (statementId) => evidence.provesMust(statementId),
    maxPages,
  );
  // Making room must not open a gap either: such a job keeps its heading.
  const fit = new Map(fitted.map((item) => [item.entryId, item]));
  closeGaps(sorted, fit, now);
  const plan = sorted.flatMap(({ id }) => fit.get(id) ?? []);
  return { items: plan, ...evidence.missingFrom(plan), maxPages };
}

function decide(item: Item, evidence: Evidence, now: string): PlanItem {
  const { id, entry } = item;
  const { kind } = entry.details;
  const best = evidence.bestFor(id);
  const strong = best.filter((requirementId) => evidence.isStrong(id, requirementId));
  if (strong.length > 0) {
    const old = endedLongAgo(entry, now);
    const reason: Reason = { kind: old ? "PROVES_OLD" : "PROVES", requirementIds: strong };
    return show(item, "keep", reason, evidence, LIMIT.proves, ENOUGH);
  }
  if (best.length > 0) {
    const reason: Reason = { kind: "PARTLY", requirementIds: best };
    return show(item, "keep", reason, evidence, LIMIT.partly);
  }
  if (kind === "education" || kind === "language") {
    return show(item, "keep", { kind: "ALWAYS" }, evidence, 0);
  }
  const supported = evidence.supportedBy(id);
  const [first] = supported;
  if (first === undefined) return show(item, "drop", { kind: "NO_MATCH" }, evidence, 0);
  if (kind === "skill" || kind === "certification" || kind === "publication") {
    // One line at most, so there is nothing to shorten.
    return show(item, "keep", { kind: "PROVES", requirementIds: supported }, evidence, 0);
  }
  const byEntryId = evidence.bestEntry(first) ?? id;
  const reason: Reason = { kind: "REPEATED", requirementIds: supported, byEntryId };
  return show(item, "shorten", reason, evidence, LIMIT.repeated);
}

/** Everything, in the user's own order: what a complete CV is for. */
function inFull(item: Item, evidence: Evidence, always?: Reason): PlanItem {
  const best = evidence.bestFor(item.id).filter((id) => evidence.isStrong(item.id, id));
  const reason: Reason =
    always ?? (best.length > 0 ? { kind: "PROVES", requirementIds: best } : { kind: "COMPLETE" });
  return {
    entryId: item.id,
    decision: "keep",
    reason,
    statementIds: item.entry.statements.map(({ id }) => id),
    leftOut: [],
  };
}

function byUser(
  item: Item,
  decision: Decision,
  evidence: Evidence,
  complete: boolean | undefined,
): PlanItem {
  if (complete && decision === "keep") {
    return { ...inFull(item, evidence), reason: { kind: "USER" } };
  }
  const limit = { keep: LIMIT.proves, shorten: LIMIT.repeated, drop: 0 }[decision];
  return show(item, decision, { kind: "USER" }, evidence, limit, limit);
}

/** Picks the statements: those that support something first, then others up to `atLeast`. */
function show(
  { id: entryId, entry }: Item,
  decision: Decision,
  reason: Reason,
  evidence: Evidence,
  limit: number,
  atLeast = 0,
): PlanItem {
  const weighed = entry.statements
    .map(({ id }, index) => ({ id, index, weight: evidence.weight(id) }))
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  const useful = weighed.filter(({ weight }) => weight > 0).length;
  const count = Math.min(limit, Math.max(useful, atLeast));
  const other = reason.kind === "REPEATED" ? ("REPEATED" as const) : ("NO_ROOM" as const);
  return {
    entryId,
    decision,
    reason,
    statementIds: weighed.slice(0, count).map(({ id }) => id),
    leftOut: weighed.slice(count).map(({ id, weight }) => ({
      statementId: id,
      reason: weight > 0 ? other : ("NO_MATCH" as const),
    })),
  };
}

const isDroppedByRules = (item: PlanItem | undefined): item is PlanItem =>
  item?.decision === "drop" && item.reason.kind === "NO_MATCH";

/** Brings an entry back as a short one. */
function bringBack(item: PlanItem, entry: Entry, reason: Reason, statements: number): PlanItem {
  const ids = entry.statements.map(({ id }) => id);
  return {
    ...item,
    decision: "shorten",
    reason,
    statementIds: ids.slice(0, statements),
    leftOut: ids.slice(statements).map((id) => ({ statementId: id, reason: "NO_MATCH" as const })),
  };
}

function keepLatestJob(sorted: Item[], items: Map<string, PlanItem>): void {
  const latest = sorted.find(({ entry }) => entry.details.kind === "job");
  const item = latest && items.get(latest.id);
  if (latest && isDroppedByRules(item)) {
    items.set(latest.id, bringBack(item, latest.entry, { kind: "RECENT" }, LIMIT.recent));
  }
}

/** Dropping a job must not make it look as if the user did nothing at the time. */
function closeGaps(sorted: Item[], items: Map<string, PlanItem>, now: string): void {
  const isShown = ({ id }: Item) => items.get(id)?.decision !== "drop";
  // Work for one client of an employer stands under that employer's whole time
  // there, so it shows all of it, whichever of the other clients are left out.
  const whole = new Map<string, Item[]>();
  for (const { members } of employments(sorted)) {
    for (const { id } of members) whole.set(id, members);
  }
  const periods = (kinds: string[]): Period[] =>
    sorted
      .filter((item) => isShown(item) && kinds.includes(item.entry.details.kind))
      .flatMap((item) => whole.get(item.id) ?? [item])
      .flatMap(({ entry }) => periodOf(entry.details, now) ?? []);

  for (const { id, entry } of sorted) {
    const item = items.get(id);
    const period = entry.details.kind === "job" ? periodOf(entry.details, now) : null;
    const noRoom = item?.decision === "drop" && item.reason.kind === "NO_ROOM";
    if (item === undefined || !(isDroppedByRules(item) || noRoom) || period === null) continue;
    // Before the earliest job shown there is no gap, only a career that starts later.
    const earliest = Math.min(...periods(["job"]).map(({ start }) => start));
    // Only other work covers it. Study at the same time does not: a reader
    // would take the years for study alone, and work usually counts for more.
    const months = longestUncovered(period, periods(["job"]), earliest);
    if (months < WORRYING_GAP) continue;
    const reason: Reason = { kind: "GAP", months };
    // What was cut for room keeps the reasons its lines were left out for.
    items.set(
      id,
      noRoom ? { ...item, decision: "shorten", reason } : bringBack(item, entry, reason, 0),
    );
  }
}

/** A very short list of skills looks odd, so a few that support nothing may stay. */
function addSkills(sorted: Item[], items: Map<string, PlanItem>): void {
  const skills = sorted.filter(({ entry }) => entry.details.kind === "skill");
  let shown = skills.filter(({ id }) => items.get(id)?.decision !== "drop").length;
  for (const { id } of skills) {
    const item = items.get(id);
    if (shown >= FEW_SKILLS || !isDroppedByRules(item)) continue;
    items.set(id, { ...item, decision: "keep", reason: { kind: "ROOM" } });
    shown += 1;
  }
}

function endedLongAgo(entry: Entry, now: string): boolean {
  const period = periodOf(entry.details, now);
  return period !== null && month(now, 1) - period.end > OLD_AFTER;
}

function yearsOfWork(entries: Item[], now: string): number {
  const starts = entries
    .filter(({ entry }) => entry.details.kind === "job")
    .flatMap(({ entry }) => periodOf(entry.details, now)?.start ?? []);
  return starts.length === 0 ? 0 : (month(now, 1) - Math.min(...starts)) / 12;
}

/** Answers questions about which entry supports which requirement. */
class Evidence {
  private readonly matches: Match[];
  private readonly must: Set<string>;
  /** The best entry for each requirement: the strongest, then the most recent. */
  private readonly best = new Map<string, string>();
  private readonly requirementIds: string[];

  constructor(entries: Item[], requirements: Requirement[], matches: Match[]) {
    // A personal quality is not something a CV shows or fails to show.
    this.requirementIds = requirements
      .filter(({ importance }) => importance !== "trait")
      .map(({ id }) => id);
    this.must = new Set(
      requirements.filter(({ importance }) => importance === "must").map(({ id }) => id),
    );
    // A match may only name what really is in the profile and the job.
    const statementsOf = new Map(
      entries.map(({ id, entry }) => [id, new Set(entry.statements.map((s) => s.id))]),
    );
    this.matches = matches.filter(
      ({ requirementId, entryId, statementId }) =>
        this.requirementIds.includes(requirementId) &&
        statementsOf.has(entryId) &&
        (statementId === undefined || statementsOf.get(entryId)?.has(statementId)),
    );
    const byAge = [...entries].sort((a, b) => compareEntries(a.entry.details, b.entry.details));
    // Work shows more than a bare mention in a list of skills, and more than what
    // people say about themselves in general.
    const rank = ({ entry }: Item) => ["skill", "about"].indexOf(entry.details.kind);
    const order = [...byAge].sort((a, b) => rank(a) - rank(b));
    for (const requirementId of this.requirementIds) {
      const strong = order.find(({ id }) => this.isStrong(id, requirementId));
      const any = order.find(({ id }) => this.supportedBy(id).includes(requirementId));
      const winner = strong ?? any;
      if (winner) this.best.set(requirementId, winner.id);
    }
  }

  supportedBy(entryId: string): string[] {
    const found = this.matches.filter((match) => match.entryId === entryId);
    return this.requirementIds.filter((id) => found.some((match) => match.requirementId === id));
  }

  isStrong(entryId: string, requirementId: string): boolean {
    return this.matches.some(
      (match) =>
        match.entryId === entryId &&
        match.requirementId === requirementId &&
        match.strength === "strong",
    );
  }

  bestEntry(requirementId: string): string | undefined {
    return this.best.get(requirementId);
  }

  bestFor(entryId: string): string[] {
    return this.requirementIds.filter((id) => this.best.get(id) === entryId);
  }

  /** How much a statement helps: clear proof of a must-have counts most. */
  weight(statementId: string): number {
    return this.matches
      .filter((match) => match.statementId === statementId)
      .reduce((sum, { requirementId, strength }) => {
        return sum + (this.must.has(requirementId) ? 3 : 1) * (strength === "strong" ? 2 : 1);
      }, 0);
  }

  provesMust(statementId: string): boolean {
    return this.matches.some(
      (match) =>
        match.statementId === statementId &&
        match.strength === "strong" &&
        this.must.has(match.requirementId),
    );
  }

  /** What the CV as planned shows nothing for, and what it shows only partly. */
  missingFrom(items: PlanItem[]): { unmetIds: string[]; partlyIds: string[] } {
    const shown = new Map(
      items
        .filter(({ decision }) => decision !== "drop")
        .map(({ entryId, statementIds }) => [entryId, new Set(statementIds)]),
    );
    // A statement that was cut proves nothing to the reader.
    const visible = this.matches.filter(({ entryId, statementId }) => {
      const statements = shown.get(entryId);
      return statements && (statementId === undefined || statements.has(statementId));
    });
    const has = (id: string, strength?: Match["strength"]) =>
      visible.some(
        (m) => m.requirementId === id && (strength === undefined || m.strength === strength),
      );
    return {
      unmetIds: this.requirementIds.filter((id) => !has(id)),
      partlyIds: this.requirementIds.filter((id) => has(id) && !has(id, "strong")),
    };
  }
}
