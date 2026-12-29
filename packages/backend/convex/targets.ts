/** The positions the signed-in user wants to apply for. */
import { editTargetBrief, moveApplication, postingAddress, type CvErrorCode } from "@cv/core";
import {
  Application,
  ApplicationStatus,
  CvLanguage,
  Link,
  TargetBrief,
  TargetCountry,
  TargetEdit,
  TargetInput,
} from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { backendError } from "./lib/errors";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { userMutation, userQuery } from "./lib/functions";
import { randomIds } from "./lib/profileRows";
import { getsScriptedAnswers } from "./lib/scripted";

const MAX_TARGETS = 50;
const MAX_AT_ONCE = 10;
/** The reader gives up after four minutes, so by then something broke. */
const STUCK_AFTER = 10 * MINUTE;

/** Every reading costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  targetPerUser: { kind: "fixed window", rate: 40, period: DAY },
  targetOverall: { kind: "fixed window", rate: 600, period: DAY },
  /** Opening a page costs nothing, but nobody needs this many. */
  linkPerUser: { kind: "fixed window", rate: 60, period: DAY },
});

export const settings = {
  country: zodToConvex(TargetCountry),
  cvLanguage: zodToConvex(CvLanguage),
};
const result = v.union(
  v.object({ kind: v.literal("failed"), code: v.string() }),
  v.object({ kind: v.literal("ready"), brief: zodToConvex(TargetBrief) }),
);

/** The user's positions, newest first. */
export const list = userQuery({
  args: {},
  returns: v.array(
    v.object({
      id: v.id("targets"),
      ...settings,
      /** What to call it until it has been read. */
      label: v.string(),
      link: v.union(v.string(), v.null()),
      application: v.union(zodToConvex(Application), v.null()),
      state: v.union(v.object({ kind: v.literal("reading") }), result),
    }),
  ),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("targets")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .order("desc")
      .take(MAX_TARGETS);
    return rows.map(({ _id, country, cvLanguage, input, link, application, state }) => ({
      id: _id,
      country,
      cvLanguage,
      label: input.kind === "title" ? input.title : (input.text.split("\n")[0] ?? "").slice(0, 100),
      link: link ?? null,
      application: application ?? null,
      state,
    }));
  },
});

/** Adds one or more positions and starts reading them. */
export const add = userMutation({
  args: {
    requestId: v.string(),
    ...settings,
    inputs: v.array(zodToConvex(TargetInput)),
    link: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await addAll(ctx, ctx.userId, args);
    return null;
  },
});

/** Whether this account may have a page opened for it now, and by what. */
export const openLink = internalMutation({
  args: { userId: v.id("users") },
  returns: v.object({ scripted: v.boolean() }),
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get("users", userId);
    if (user === null) throw backendError("NOT_SIGNED_IN");
    if (!(await hasNoLimits(ctx, userId))) {
      await checkBudget(ctx);
      const allowed = await limiter.limit(ctx, "linkPerUser", { key: userId });
      if (!allowed.ok) throw backendError("LINK_LIMIT");
    }
    return { scripted: getsScriptedAnswers(user.email) };
  },
});

/** Adds the posting that was found behind a link. */
export const addFound = internalMutation({
  args: {
    userId: v.id("users"),
    requestId: v.string(),
    ...settings,
    text: v.string(),
    link: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, { userId, text, ...rest }) => {
    await addAll(ctx, userId, { ...rest, inputs: [{ kind: "posting", text }] });
    return null;
  },
});

async function addAll(
  ctx: MutationCtx,
  userId: Id<"users">,
  {
    requestId,
    country,
    cvLanguage,
    inputs,
    link,
  }: {
    requestId: string;
    country: TargetCountry;
    cvLanguage: CvLanguage;
    inputs: TargetInput[];
    link?: string | undefined;
  },
): Promise<void> {
  if (link !== undefined && !Link.safeParse(link).success) throw backendError("TARGET_INVALID");
  const from = link === undefined ? undefined : withoutTracking(link);
  const parsed = inputs.map((input) => TargetInput.safeParse(input));
  if (parsed.length === 0 || parsed.length > MAX_AT_ONCE) throw backendError("TARGET_INVALID");
  const rows = await ctx.db
    .query("targets")
    .withIndex("by_owner", (q) => q.eq("ownerId", userId))
    .take(MAX_TARGETS);
  const isNew = !rows.some((row) => row.requestId.startsWith(`${requestId}:`));
  if (!isNew) return;
  if (rows.length + parsed.length > MAX_TARGETS) throw backendError("TARGETS_FULL");
  await payFor(ctx, userId, parsed.length);
  for (const [index, input] of parsed.entries()) {
    if (!input.success) throw backendError("TARGET_INVALID");
    const id = await ctx.db.insert("targets", {
      ownerId: userId,
      schemaVersion: 1,
      requestId: `${requestId}:${index}`,
      country,
      cvLanguage,
      input: input.data,
      ...(from !== undefined && { link: from }),
      attempt: 1,
      state: { kind: "reading" },
    });
    await startReading(ctx, id, 1);
  }
}

/** The link to keep with a job: without what it says about how the user found the job. */
function withoutTracking(link: string): string {
  try {
    return postingAddress(link);
  } catch {
    return link;
  }
}

/** Reads a position again after a failure. */
export const retry = userMutation({
  args: { id: v.id("targets") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const row = await ownTarget(ctx, id);
    if (row.state.kind !== "failed") return null;
    await payFor(ctx, ctx.userId, 1);
    const attempt = row.attempt + 1;
    await ctx.db.patch("targets", id, { attempt, state: { kind: "reading" } });
    await startReading(ctx, id, attempt);
    return null;
  },
});

/** Saves the user's corrections to what the position asks for. */
export const edit = userMutation({
  args: { id: v.id("targets"), ...settings, edit: zodToConvex(TargetEdit) },
  returns: v.null(),
  handler: async (ctx, { id, country, cvLanguage, edit: change }) => {
    const row = await ownTarget(ctx, id);
    const parsed = TargetEdit.safeParse(change);
    if (row.state.kind !== "ready" || !parsed.success) throw backendError("TARGET_INVALID");
    const brief = editTargetBrief(row.state.brief, parsed.data, randomIds);
    await ctx.db.patch("targets", id, { country, cvLanguage, state: { kind: "ready", brief } });
    return null;
  },
});

/** Records where the application for a position stands, as of today. */
export const setStatus = userMutation({
  args: { id: v.id("targets"), status: zodToConvex(ApplicationStatus) },
  returns: v.null(),
  handler: async (ctx, { id, status }) => {
    const row = await ownTarget(ctx, id);
    const today = new Date().toISOString().slice(0, 10);
    const application = moveApplication(row.application, status, today);
    await ctx.db.patch("targets", id, { application });
    return null;
  },
});

export const remove = userMutation({
  args: { id: v.id("targets") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await ownTarget(ctx, id);
    const cv = await ctx.db
      .query("tailoredCvs")
      .withIndex("by_target", (q) => q.eq("targetId", id))
      .unique();
    if (cv) await ctx.db.delete("tailoredCvs", cv._id);
    await ctx.db.delete("targets", id);
    return null;
  },
});

/** What the reader needs to know. Null once this attempt no longer matters. */
export const toRead = internalQuery({
  args: { id: v.id("targets"), attempt: v.number() },
  returns: v.union(
    v.object({
      input: zodToConvex(TargetInput),
      country: zodToConvex(TargetCountry),
      scripted: v.boolean(),
    }),
    v.null(),
  ),
  handler: async (ctx, { id, attempt }) => {
    const row = await ctx.db.get("targets", id);
    if (row?.state.kind !== "reading" || row.attempt !== attempt) return null;
    const owner = await ctx.db.get("users", row.ownerId);
    const scripted = getsScriptedAnswers(owner?.email);
    return { input: row.input, country: row.country, scripted };
  },
});

export const finish = internalMutation({
  args: { id: v.id("targets"), attempt: v.number(), result },
  returns: v.null(),
  handler: async (ctx, { id, attempt, result: state }) => {
    const row = await ctx.db.get("targets", id);
    // Deleted, or being read again, in the meantime.
    if (row?.state.kind !== "reading" || row.attempt !== attempt) return null;
    await ctx.db.patch("targets", id, { state });
    return null;
  },
});

async function startReading(
  ctx: Pick<MutationCtx, "scheduler">,
  id: Id<"targets">,
  attempt: number,
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.readTarget.run, { id, attempt });
  const code: CvErrorCode = "TARGET_FAILED";
  const stuck = { id, attempt, result: { kind: "failed" as const, code } };
  await ctx.scheduler.runAfter(STUCK_AFTER, internal.targets.finish, stuck);
}

async function payFor(ctx: MutationCtx, userId: Id<"users">, count: number): Promise<void> {
  if (await hasNoLimits(ctx, userId)) return;
  await checkBudget(ctx);
  const perUser = await limiter.limit(ctx, "targetPerUser", { key: userId, count });
  if (!perUser.ok) throw backendError("TARGET_LIMIT");
  const overall = await limiter.limit(ctx, "targetOverall", { count });
  if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
}

/** Someone else's position looks exactly like a missing one. */
async function ownTarget(
  ctx: Pick<MutationCtx, "db"> & { userId: Id<"users"> },
  id: Id<"targets">,
): Promise<Doc<"targets">> {
  const row = await ctx.db.get("targets", id);
  if (row?.ownerId !== ctx.userId) throw backendError("TARGET_NOT_FOUND");
  return row;
}
