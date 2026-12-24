import type { Messages } from "next-intl";

export type SignInErrorKey = keyof Messages["AuthError"];

const KEYS: Record<SignInErrorKey, true> = {
  EMAIL_INVALID: true,
  CODE_RATE_LIMITED: true,
  CODE_WRONG: true,
  EMAIL_NOT_SENT: true,
};

/** The message to show for a failed sign-in step; `fallback` when the error names no code. */
export function signInErrorKey(error: unknown, fallback: SignInErrorKey): SignInErrorKey {
  const text = error instanceof Error ? error.message : "";
  const code = /"code":"([A-Z_]+)"/.exec(text)?.[1];
  return code !== undefined && Object.hasOwn(KEYS, code) ? (code as SignInErrorKey) : fallback;
}
