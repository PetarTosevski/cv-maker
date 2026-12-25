// Signs a new account in on the local backend, for the live checks.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { URL, URLSearchParams } from "node:url";

const backend = new URL("../../packages/backend/", import.meta.url);
const require = createRequire(new URL("package.json", backend));
const { ConvexHttpClient } = require("convex/browser");
export const { anyApi: api } = require("convex/server");

const env = Object.fromEntries(
  readFileSync(new URL(".env.test.local", backend), "utf8")
    .split("\n")
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => line.split(/=(.*)/).slice(0, 2)),
);

export async function signIn() {
  // Not example.com: that address gets the scripted answers.
  const email = `${randomUUID()}@live-check.test`;
  const client = new ConvexHttpClient(env.CONVEX_URL);
  await client.action(api.auth.signIn, { provider: "email-code", params: { email } });
  const query = new URLSearchParams({ email, secret: env.TEST_SIGN_IN_SECRET });
  const response = await globalThis.fetch(`${env.CONVEX_SITE_URL}/test/code?${query}`);
  const { code } = await response.json();
  const params = { email, code };
  const { tokens } = await client.action(api.auth.signIn, { provider: "email-code", params });
  client.setAuth(tokens.token);
  return client;
}
