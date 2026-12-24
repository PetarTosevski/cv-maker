import { readFileSync } from "node:fs";

const FILE = new URL("../../../packages/backend/.env.test.local", import.meta.url);

function setting(name: string): string {
  const value = new RegExp(`^${name}=(.+)$`, "m").exec(readFileSync(FILE, "utf8"))?.[1];
  if (value === undefined) throw new Error(`${name} is missing. Run \`pnpm backend:setup\`.`);
  return value;
}

/** The newest code the local backend made for this address. */
export async function signInCode(email: string): Promise<string> {
  const query = new URLSearchParams({ email, secret: setting("TEST_SIGN_IN_SECRET") });
  const response = await fetch(`${setting("CONVEX_SITE_URL")}/test/code?${query}`);
  if (!response.ok) throw new Error(`No sign-in code: ${response.status}`);
  return ((await response.json()) as { code: string }).code;
}
