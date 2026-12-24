/**
 * Local test backend only: keeps each sign-in code so a developer can read it
 * in the terminal and the browser tests can fetch it.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
// eslint-disable-next-line no-restricted-imports -- a test route, closed by testSecretMatches
import { env, httpAction, internalMutation, internalQuery } from "./_generated/server";
import { testMode, testSecretMatches } from "./lib/testMode";

export const record = internalMutation({
  args: { email: v.string(), code: v.string() },
  returns: v.null(),
  handler: async (ctx, { email, code }) => {
    if (!testMode(env)) throw new Error("Codes are stored only on a local test backend.");
    await ctx.db.insert("testCodes", { email, code });
    console.log(`Sign-in code: ${code}`);
    return null;
  },
});

export const latest = internalQuery({
  args: { email: v.string() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { email }) => {
    const row = await ctx.db
      .query("testCodes")
      .withIndex("by_email", (q) => q.eq("email", email))
      .order("desc")
      .first();
    return row?.code ?? null;
  },
});

/** Every refusal is a plain 404, so a cloud deployment never reveals the route. */
export const codeRoute = httpAction(async (ctx, request) => {
  const url = new URL(request.url);
  const email = url.searchParams.get("email");
  if (!testSecretMatches(env, url.searchParams.get("secret")) || !email) {
    return new Response(null, { status: 404 });
  }
  const code = await ctx.runQuery(internal.testCodes.latest, { email });
  if (code === null) return new Response(null, { status: 404 });
  return Response.json({ code }, { headers: { "Cache-Control": "no-store" } });
});
