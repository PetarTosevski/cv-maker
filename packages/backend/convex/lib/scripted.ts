import { env } from "../_generated/server";
import { testMode } from "./testMode";

/**
 * Whether this account gets prepared answers instead of the AI's. The browser
 * tests sign in as @example.com, an address nobody can own. On a local backend
 * those accounts never reach the API, so tests never cost money.
 */
export function getsScriptedAnswers(email: string | undefined): boolean {
  return testMode(env) && (email ?? "").endsWith("@example.com");
}
