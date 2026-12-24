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

async function signedIn(ctx: Pick<QueryCtx, "auth">): Promise<{ userId: Id<"users"> }> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw backendError("NOT_SIGNED_IN");
  return { userId };
}

export const userQuery = customQuery(query, customCtx(signedIn));
export const userMutation = customMutation(mutation, customCtx(signedIn));
export const userAction = customAction(action, customCtx(signedIn));
