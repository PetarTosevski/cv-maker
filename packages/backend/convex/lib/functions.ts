/**
 * The only builders for functions the browser can call. Each requires a
 * signed-in account and puts its id on `ctx.userId`, so no function can forget
 * the check. Lint keeps the raw builders out of every other file.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import {
  customAction,
  customCtx,
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import type { Id } from "../_generated/dataModel";
import { action, mutation, query, type QueryCtx } from "../_generated/server";
import { backendError } from "./errors";

interface Signed {
  userId: Id<"users">;
}

async function identified(ctx: Pick<QueryCtx, "auth">): Promise<Signed> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw backendError("NOT_SIGNED_IN");
  return { userId };
}

/** A sign-in outlives a deleted account by up to an hour, so the account has to exist too. */
async function signedIn(ctx: Pick<QueryCtx, "auth" | "db">): Promise<Signed> {
  const signed = await identified(ctx);
  if ((await ctx.db.get("users", signed.userId)) === null) throw backendError("NOT_SIGNED_IN");
  return signed;
}

export const userQuery = customQuery(query, customCtx(signedIn));
export const userMutation = customMutation(mutation, customCtx(signedIn));
/** Actions can't read the database: the mutation they run must check that the account exists. */
export const userAction = customAction(action, customCtx(identified));
