/** Sign-in by emailed one-time code: making a code, limiting them and choosing where it goes. */
import { Email } from "@convex-dev/auth/providers/Email";
import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { normalizeEmail } from "@cv/protocol";
import { components, internal } from "../_generated/api";
import { env, type ActionCtx, type MutationCtx } from "../_generated/server";
import { codeEmail } from "./codeEmail";
import { backendError } from "./errors";
import { sendWithResend } from "./resend";
import { testMode } from "./testMode";

const CODE_DIGITS = 6;
const CODE_MINUTES = 15;

/** So nobody can flood an inbox or use up the email quota. */
const limiter = new RateLimiter(components.rateLimiter, {
  codePerAddress: { kind: "fixed window", rate: 5, period: HOUR },
  codeOverall: { kind: "fixed window", rate: 200, period: HOUR },
});

/** Forgets how many codes an address asked for, along with the address. */
export async function forgetAddress(ctx: MutationCtx, email: string): Promise<void> {
  await limiter.reset(ctx, "codePerAddress", { key: email });
}

/** A uniformly random code: values that would favour some digits are drawn again. */
function randomCode(): string {
  const range = 10 ** CODE_DIGITS;
  const limit = 2 ** 32 - (2 ** 32 % range);
  const buffer = new Uint32Array(1);
  let value = limit;
  while (value >= limit) value = crypto.getRandomValues(buffer)[0] ?? limit;
  return String(value % range).padStart(CODE_DIGITS, "0");
}

async function sendCode(ctx: ActionCtx, email: string, code: string): Promise<void> {
  // Accounts are keyed by the address exactly as sent, so only the normalised
  // spelling is accepted. Otherwise one person could end up with two accounts.
  if (normalizeEmail(email) !== email) throw backendError("EMAIL_INVALID");
  if (testMode(env)) {
    await ctx.runMutation(internal.testCodes.record, { email, code });
    return;
  }
  const perAddress = await limiter.limit(ctx, "codePerAddress", { key: email });
  if (!perAddress.ok) throw backendError("CODE_RATE_LIMITED");
  const overall = await limiter.limit(ctx, "codeOverall");
  if (!overall.ok) throw backendError("CODE_RATE_LIMITED");
  const settings = { key: env.AUTH_RESEND_KEY, from: env.MAIL_FROM };
  await sendWithResend(settings, email, codeEmail(code, CODE_MINUTES));
}

export const codeProvider = Email({
  id: "email-code",
  maxAge: CODE_MINUTES * 60,
  generateVerificationToken: () => Promise.resolve(randomCode()),
  // Convex Auth passes the action ctx as a second argument; its types omit it.
  async sendVerificationRequest({ identifier, token }, ctx?: unknown) {
    await sendCode(ctx as ActionCtx, identifier, token);
  },
});
