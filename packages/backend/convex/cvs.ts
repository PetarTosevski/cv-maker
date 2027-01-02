/** The CVs tailored to the signed-in user's jobs. */
import {
  jobFit,
  keepSettled,
  mergeWording,
  missingWriting,
  wordedParts,
  type CvErrorCode,
} from "@cv/core";
import {
  CvExtras,
  CvLayout,
  CvPlan,
  Decision,
  EntryKind,
  JobFit,
  Match,
  CvLanguage,
  ProfileSnapshot,
  TargetBrief,
  TargetCountry,
  WordedText,
  Wording,
  WritingStyle,
} from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { documentOf, extrasOf, layoutOf, partsOf, planOf, styleOf } from "./lib/cvRow";
import { backendError } from "./lib/errors";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { userMutation, userQuery } from "./lib/functions";
import { readProfile } from "./lib/profileRows";
import { getsScriptedAnswers } from "./lib/scripted";
import { rewordPart, WordingPart } from "./lib/wordingParts";

/** Three questions of up to four minutes each; after this something broke. */
const STUCK_AFTER = 13 * MINUTE;

/** Every CV costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  cvPerUser: { kind: "fixed window", rate: 30, period: DAY },
  cvOverall: { kind: "fixed window", rate: 400, period: DAY },
});

const state = v.union(
  v.object({ kind: v.literal("working") }),
  v.object({ kind: v.literal("failed"), code: v.string() }),
  v.object({ kind: v.literal("ready") }),
);

/** Which jobs have a CV, how far each one is, how well it matches, and how many lines are left to check. */
export const states = userQuery({
  args: {},
  returns: v.array(
    v.object({
      targetId: v.id("targets"),
      state,
      unsettled: v.number(),
      fit: v.union(v.null(), zodToConvex(JobFit)),
    }),
  ),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("tailoredCvs")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .take(100);
    return rows.map((row) => {
      const plan = planOf(row);
      return {
        targetId: row.targetId,
        state: row.state,
        unsettled: unsettledIn(row, plan),
        fit: plan && jobFit(row.brief.requirements, plan),
      };
    });
  },
});

function unsettledIn(row: Doc<"tailoredCvs">, plan: CvPlan | null): number {
  if (plan === null || row.wording === null) return 0;
  const parts = wordedParts(row.wording, row.snapshot, documentOf(row, plan, row.wording));
  return parts.filter(({ worded }) => worded.status === "check").length;
}

const cvBody = {
  id: v.string(),
  title: v.string(),
  context: v.string(),
  dates: v.string(),
  statements: v.array(v.object({ id: v.string(), text: v.string() })),
};
const cvItem = v.object({ ...cvBody, place: v.string(), parts: v.array(v.object(cvBody)) });

/** The CV for one job, with what was decided and why. Null if there is none. */
export const get = userQuery({
  args: { targetId: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      id: v.id("tailoredCvs"),
      state,
      brief: zodToConvex(TargetBrief),
      cvLanguage: zodToConvex(CvLanguage),
      country: zodToConvex(TargetCountry),
      layout: zodToConvex(CvLayout),
      style: zodToConvex(WritingStyle),
      extras: zodToConvex(CvExtras),
      snapshot: zodToConvex(ProfileSnapshot),
      /** The profile or the job has changed since. */
      outdated: v.boolean(),
      cv: v.union(
        v.null(),
        v.object({
          plan: zodToConvex(CvPlan),
          wording: zodToConvex(Wording),
          document: v.object({
            name: v.string(),
            headline: v.string(),
            contact: v.array(v.object({ label: v.string(), value: v.string() })),
            contactAsList: v.boolean(),
            photo: v.boolean(),
            privacyLine: v.union(v.string(), v.null()),
            summary: v.union(v.null(), v.object({ title: v.string(), text: v.string() })),
            sections: v.array(
              v.object({
                kind: zodToConvex(EntryKind),
                title: v.string(),
                inline: v.boolean(),
                items: v.array(cvItem),
              }),
            ),
          }),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const targetId = ctx.db.normalizeId("targets", args.targetId);
    const target = targetId && (await ctx.db.get("targets", targetId));
    if (target?.ownerId !== ctx.userId) return null;
    const row = await cvFor(ctx, target._id);
    if (row === null) return null;
    const plan = planOf(row);
    const { wording } = row;
    return {
      id: row._id,
      state: row.state,
      brief: row.brief,
      cvLanguage: row.cvLanguage,
      country: row.country,
      layout: layoutOf(row),
      style: styleOf(row),
      extras: extrasOf(row),
      snapshot: row.snapshot,
      outdated: isOutdated(row, await readProfile(ctx), target),
      cv: plan &&
        wording && {
          plan,
          wording,
          document: documentOf(row, plan, wording),
        },
    };
  },
});

/** Makes the CV for a job, or makes it again from the profile as it is now. */
export const make = userMutation({
  args: { targetId: v.id("targets") },
  returns: v.null(),
  handler: async (ctx, { targetId }) => {
    const target = await ctx.db.get("targets", targetId);
    if (target?.ownerId !== ctx.userId) throw backendError("TARGET_NOT_FOUND");
    if (target.state.kind !== "ready") throw backendError("TARGET_NOT_READY");
    const previous = await cvFor(ctx, targetId);
    // A double click, or another tab.
    if (previous?.state.kind === "working") return null;
    const snapshot = await readProfile(ctx);
    if (snapshot.entries.length === 0) throw backendError("PROFILE_EMPTY");
    await payFor(ctx);
    const known = new Set<string>(snapshot.entries.map(({ id }) => id));
    const row = {
      ownerId: ctx.userId,
      targetId,
      schemaVersion: 1 as const,
      snapshot,
      country: target.country,
      cvLanguage: target.cvLanguage,
      brief: target.state.brief,
      madeOn: new Date().toISOString().slice(0, 10),
      matches: null,
      // What the user decided about an entry still holds.
      overrides: (previous?.overrides ?? []).filter(({ entryId }) => known.has(entryId)),
      wording: null,
      layout: previous?.layout ?? ("classic" as const),
      style: previous?.style ?? ("auto" as const),
      ...(previous?.extras && { extras: previous.extras }),
      attempt: (previous?.attempt ?? 0) + 1,
      state: { kind: "working" as const },
    };
    if (previous) await ctx.db.replace("tailoredCvs", previous._id, row);
    const id = previous?._id ?? (await ctx.db.insert("tailoredCvs", row));
    await startWork(ctx, id, row.attempt);
    return null;
  },
});

/** Sets what happens to one entry, or gives the choice back to the rules with null. */
export const decide = userMutation({
  args: {
    id: v.id("tailoredCvs"),
    entryId: v.string(),
    decision: v.union(zodToConvex(Decision), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, { id, entryId, decision }) => {
    const row = await ownReadyCv(ctx, id);
    if (!row.snapshot.entries.some((item) => item.id === entryId)) {
      throw backendError("TAILORED_NOT_FOUND");
    }
    const overrides = row.overrides.filter((item) => item.entryId !== entryId);
    if (decision !== null) overrides.push({ entryId, decision });
    await applyChoice(ctx, row, { overrides });
    return null;
  },
});

/** Changes the kind of CV: the order of its sections, and sometimes how much it shows. */
export const setLayout = userMutation({
  args: { id: v.id("tailoredCvs"), layout: zodToConvex(CvLayout) },
  returns: v.null(),
  handler: async (ctx, { id, layout }) => {
    await applyChoice(ctx, await ownReadyCv(ctx, id), { layout });
    return null;
  },
});

/** Switches personal details on or off for this CV. */
export const setExtras = userMutation({
  args: { id: v.id("tailoredCvs"), extras: zodToConvex(CvExtras) },
  returns: v.null(),
  handler: async (ctx, { id, extras }) => {
    await ownReadyCv(ctx, id);
    await ctx.db.patch("tailoredCvs", id, { extras });
    return null;
  },
});

/** Writes the lines again in another style. What the user wrote or confirmed stays. */
export const setStyle = userMutation({
  args: { id: v.id("tailoredCvs"), style: zodToConvex(WritingStyle) },
  returns: v.null(),
  handler: async (ctx, { id, style }) => {
    const row = await ownReadyCv(ctx, id);
    if (row.wording === null || styleOf(row) === style) return null;
    await payFor(ctx);
    const attempt = row.attempt + 1;
    const wording = keepSettled(row.wording);
    await ctx.db.patch("tailoredCvs", id, { style, wording, attempt, state: { kind: "working" } });
    await startWork(ctx, id, attempt);
    return null;
  },
});

/** Changes one text of the CV: the user's own version, "it's true", or the profile's words. */
export const reword = userMutation({
  args: {
    id: v.id("tailoredCvs"),
    part: WordingPart,
    change: v.union(
      v.object({ kind: v.literal("own"), text: v.string() }),
      v.object({ kind: v.literal("confirm") }),
      v.object({ kind: v.literal("original") }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { id, part, change }) => {
    const row = await ownReadyCv(ctx, id);
    if (row.wording === null) throw backendError("TAILORED_NOT_FOUND");
    if (change.kind === "own" && !WordedText.shape.text.safeParse(change.text.trim()).success) {
      throw backendError("PROFILE_INVALID");
    }
    const wording = rewordPart(row.wording, row.snapshot, part, change);
    await ctx.db.patch("tailoredCvs", id, { wording });
    return null;
  },
});

/** What the maker needs to know. Null once this attempt no longer matters. */
export const toMake = internalQuery({
  args: { id: v.id("tailoredCvs"), attempt: v.number() },
  handler: async (ctx, { id, attempt }) => {
    const row = await ctx.db.get("tailoredCvs", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    const owner = await ctx.db.get("users", row.ownerId);
    return { row, scripted: getsScriptedAnswers(owner?.email) };
  },
});

export const finish = internalMutation({
  args: {
    id: v.id("tailoredCvs"),
    attempt: v.number(),
    result: v.union(
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({
        kind: v.literal("ready"),
        matches: v.array(zodToConvex(Match)),
        added: v.union(zodToConvex(Wording), v.null()),
      }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { id, attempt, result }) => {
    const row = await ctx.db.get("tailoredCvs", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    if (result.kind === "failed") {
      await ctx.db.patch("tailoredCvs", id, { state: result });
      return null;
    }
    await ctx.db.patch("tailoredCvs", id, {
      matches: result.matches,
      wording: result.added ? mergeWording(row.wording, result.added) : row.wording,
      state: { kind: "ready" },
    });
    return null;
  },
});

/** Most choices only show or hide what is already worded, which is instant and free. */
async function applyChoice(
  ctx: MutationCtx & { userId: Id<"users"> },
  row: Doc<"tailoredCvs">,
  choice: Partial<Pick<Doc<"tailoredCvs">, "overrides" | "layout">>,
): Promise<void> {
  const next = { ...row, ...choice };
  const plan = planOf(next);
  if (plan && missingWriting({ ...partsOf(next), plan }) === null) {
    await ctx.db.patch("tailoredCvs", row._id, choice);
    return;
  }
  await payFor(ctx);
  const attempt = row.attempt + 1;
  await ctx.db.patch("tailoredCvs", row._id, { ...choice, attempt, state: { kind: "working" } });
  await startWork(ctx, row._id, attempt);
}

function isOutdated(
  row: Doc<"tailoredCvs">,
  profile: Awaited<ReturnType<typeof readProfile>>,
  target: Doc<"targets">,
): boolean {
  const same = (a: unknown, b: unknown) => stable(a) === stable(b);
  return !(
    same(row.snapshot, profile) &&
    target.state.kind === "ready" &&
    same(row.brief, target.state.brief) &&
    row.country === target.country &&
    row.cvLanguage === target.cvLanguage
  );
}

/** JSON that does not depend on the order of the fields. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_, inner: unknown) =>
    typeof inner === "object" && inner !== null && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  );
}

function cvFor(ctx: Pick<QueryCtx, "db">, targetId: Id<"targets">) {
  return ctx.db
    .query("tailoredCvs")
    .withIndex("by_target", (q) => q.eq("targetId", targetId))
    .unique();
}

async function startWork(
  ctx: Pick<MutationCtx, "scheduler">,
  id: Id<"tailoredCvs">,
  attempt: number,
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.makeCv.run, { id, attempt });
  const code: CvErrorCode = "TAILOR_FAILED";
  const stuck = { id, attempt, result: { kind: "failed" as const, code } };
  await ctx.scheduler.runAfter(STUCK_AFTER, internal.cvs.finish, stuck);
}

async function payFor(ctx: MutationCtx & { userId: Id<"users"> }): Promise<void> {
  if (await hasNoLimits(ctx, ctx.userId)) return;
  await checkBudget(ctx);
  const perUser = await limiter.limit(ctx, "cvPerUser", { key: ctx.userId });
  if (!perUser.ok) throw backendError("TAILOR_LIMIT");
  const overall = await limiter.limit(ctx, "cvOverall");
  if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
}

/** Someone else's CV looks exactly like a missing one. */
async function ownReadyCv(
  ctx: Pick<MutationCtx, "db"> & { userId: Id<"users"> },
  id: Id<"tailoredCvs">,
): Promise<Doc<"tailoredCvs">> {
  const row = await ctx.db.get("tailoredCvs", id);
  if (row?.ownerId !== ctx.userId || row.state.kind !== "ready") {
    throw backendError("TAILORED_NOT_FOUND");
  }
  return row;
}
