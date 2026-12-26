/** The signed-in user's photo, for countries where a CV may have one. Never sent to the AI. */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { backendError } from "./lib/errors";
import { userMutation, userQuery } from "./lib/functions";

/** The browser sends about 50 KB; this leaves room and keeps the database small. */
const MAX_BYTES = 300 * 1024;
const JPEG_START = [0xff, 0xd8, 0xff];

export const get = userQuery({
  args: {},
  returns: v.union(v.bytes(), v.null()),
  handler: async (ctx) => (await photoOf(ctx, ctx.userId))?.jpeg ?? null,
});

export const save = userMutation({
  args: { jpeg: v.bytes() },
  returns: v.null(),
  handler: async (ctx, { jpeg }) => {
    const start = new Uint8Array(jpeg.slice(0, JPEG_START.length));
    if (jpeg.byteLength > MAX_BYTES || !JPEG_START.every((byte, i) => start[i] === byte)) {
      throw backendError("PHOTO_INVALID");
    }
    const row = { ownerId: ctx.userId, schemaVersion: 1 as const, jpeg };
    const existing = await photoOf(ctx, ctx.userId);
    if (existing) await ctx.db.replace("profilePhotos", existing._id, row);
    else await ctx.db.insert("profilePhotos", row);
    return null;
  },
});

export const remove = userMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const existing = await photoOf(ctx, ctx.userId);
    if (existing) await ctx.db.delete("profilePhotos", existing._id);
    return null;
  },
});

function photoOf(ctx: Pick<QueryCtx, "db">, ownerId: Id<"users">) {
  return ctx.db
    .query("profilePhotos")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .unique();
}
