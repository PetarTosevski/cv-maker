/** What the AI calls used, counted per day and kind of call. No text and no account is kept. */
import { AI_TASKS, costOf } from "@cv/core";
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { userQuery } from "./lib/functions";
import { dailyBudget, dayOf, spentToday } from "./lib/budget";
import { isUnlimited } from "./lib/limits";

const DAYS = 30;
const MAX_ROWS = 1_000;
const DAY = 24 * 60 * 60 * 1_000;
const task = v.union(...AI_TASKS.map((name) => v.literal(name)));

export const record = internalMutation({
  args: { task, model: v.string(), input: v.number(), output: v.number() },
  returns: v.null(),
  handler: async (ctx, { input, output, ...kind }) => {
    const day = dayOf(Date.now());
    const row = await ctx.db
      .query("aiUsage")
      .withIndex("by_day", (q) => q.eq("day", day).eq("task", kind.task).eq("model", kind.model))
      .unique();
    if (row === null) {
      await ctx.db.insert("aiUsage", { day, ...kind, calls: 1, input, output });
    } else {
      await ctx.db.patch("aiUsage", row._id, {
        calls: row.calls + 1,
        input: row.input + input,
        output: row.output + output,
      });
    }
    return null;
  },
});

/** The last thirty days, newest first. Only for the owner's accounts: null for everyone else. */
export const recent = userQuery({
  args: {},
  returns: v.union(
    v.null(),
    v.array(
      v.object({
        day: v.string(),
        task,
        model: v.string(),
        calls: v.number(),
        input: v.number(),
        output: v.number(),
        /** An estimate in US dollars; null when the model's price isn't known. */
        cost: v.union(v.number(), v.null()),
      }),
    ),
  ),
  handler: async (ctx) => {
    const user = await ctx.db.get("users", ctx.userId);
    if (!isUnlimited(user?.email)) return null;
    const since = dayOf(Date.now() - (DAYS - 1) * DAY);
    const rows = await ctx.db
      .query("aiUsage")
      .withIndex("by_day", (q) => q.gte("day", since))
      .order("desc")
      .take(MAX_ROWS);
    return rows.map(({ day, task: kind, model, calls, input, output }) => ({
      day,
      task: kind,
      model,
      calls,
      input,
      output,
      cost: costOf({ model, input, output }),
    }));
  },
});

/** What today has cost so far and the cap on it, if one is set. Null for everyone but the owner. */
export const today = userQuery({
  args: {},
  returns: v.union(
    v.null(),
    v.object({ spent: v.number(), budget: v.union(v.number(), v.null()) }),
  ),
  handler: async (ctx) => {
    const user = await ctx.db.get("users", ctx.userId);
    if (!isUnlimited(user?.email)) return null;
    return { spent: await spentToday(ctx), budget: dailyBudget() };
  },
});
