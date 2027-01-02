import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";

/**
 * Environment variables, read through the typed `env` from `_generated/server`.
 * They live in the Convex deployment, never in the web app.
 *
 * - `AUTH_RESEND_KEY`, `MAIL_FROM`: send sign-in codes through Resend.
 * - `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`: search for jobs.
 * - `JOOBLE_KEYS`: the same with Jooble, which has a key for each country, as in
 *   `RS:key,GR:key`. `THEIRSTACK_API_KEY`: the same with TheirStack. Without
 *   them those services are left out (`lib/jobBoards.ts`).
 * - `ANTHROPIC_API_KEY`: reads CVs with Claude.
 * - `TEST_SIGN_IN_SECRET`: prints and stores codes instead of emailing them,
 *   honoured only on a local backend (`lib/testMode.ts`).
 * - `UNLIMITED_EMAILS`: the owner's own addresses, separated by commas; their
 *   accounts pay no daily limit (`lib/limits.ts`).
 * - `AI_DAILY_BUDGET_USD`: the most the AI calls of one day may cost, in US
 *   dollars; once reached, new AI work is refused until the next day (UTC) for
 *   everyone but the owner. Not set: no cap (`lib/budget.ts`).
 * - `SITE_URL`, `JWT_PRIVATE_KEY`, `JWKS`: Convex Auth.
 */
const app = defineApp({
  env: {
    ADZUNA_APP_ID: v.optional(v.string()),
    AI_DAILY_BUDGET_USD: v.optional(v.string()),
    ADZUNA_APP_KEY: v.optional(v.string()),
    ANTHROPIC_API_KEY: v.optional(v.string()),
    AUTH_RESEND_KEY: v.optional(v.string()),
    JOOBLE_KEYS: v.optional(v.string()),
    MAIL_FROM: v.optional(v.string()),
    TEST_SIGN_IN_SECRET: v.optional(v.string()),
    THEIRSTACK_API_KEY: v.optional(v.string()),
    UNLIMITED_EMAILS: v.optional(v.string()),
  },
});

app.use(rateLimiter);

export default app;
