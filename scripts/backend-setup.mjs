// One-time setup of the local Convex backend for development and the browser
// tests. Safe to run again: it keeps the existing keys and secret.
//
//   pnpm backend:setup
//
// Needs no Convex account and never touches a cloud deployment. Sign-in codes
// are printed by `pnpm dev` instead of being emailed.
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import console from "node:console";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

const BACKEND = "packages/backend";
const TEST_ENV = join(BACKEND, ".env.test.local");
const WEB_ENV = "apps/web/.env.local";
const URL = "http://127.0.0.1:3230";
const SITE_URL = "http://127.0.0.1:3231";

// The backend package's own Convex CLI, in its directory.
const convex = (...args) =>
  execFileSync("pnpm", ["--filter", "@cv/backend", "exec", "convex", ...args], {
    encoding: "utf8",
    env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
    stdio: ["ignore", "pipe", "inherit"],
  });

const readEnv = (file) =>
  existsSync(file)
    ? Object.fromEntries(
        readFileSync(file, "utf8")
          .split("\n")
          .filter((line) => line.includes("=") && !line.startsWith("#"))
          .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
      )
    : {};

const running = await globalThis.fetch(`${URL}/version`).then(
  (response) => response.ok,
  () => false,
);
// A running `pnpm backend:dev` deploys every change itself.
if (!running) {
  execFileSync("pnpm", ["--filter", "@cv/backend", "deploy:local"], { stdio: "inherit" });
}

const secret = readEnv(TEST_ENV).TEST_SIGN_IN_SECRET || randomBytes(16).toString("hex");
writeFileSync(
  TEST_ENV,
  [
    "# Local Convex backend for the browser tests (written by scripts/backend-setup.mjs).",
    `CONVEX_URL=${URL}`,
    `CONVEX_SITE_URL=${SITE_URL}`,
    `TEST_SIGN_IN_SECRET=${secret}`,
    "",
  ].join("\n"),
);

const web = { ...readEnv(WEB_ENV), NEXT_PUBLIC_CONVEX_URL: URL };
writeFileSync(
  WEB_ENV,
  Object.entries(web)
    .map(([name, value]) => `${name}=${value}\n`)
    .join(""),
);

const vars = {
  SITE_URL: "http://localhost:3000",
  TEST_SIGN_IN_SECRET: secret,
  // The owners in the browser tests, one for each kind of screen so that neither
  // asks for more sign-in codes in an hour than an address may. Only a local
  // backend ever has these.
  UNLIMITED_EMAILS: "owner-desktop@example.com,owner-phone@example.com",
};
const existing = convex("env", "list");
// The list shows `NAME=value`, or only the name when an agent runs it.
if (!/^JWT_PRIVATE_KEY\b/m.test(existing) || !/^JWKS\b/m.test(existing)) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  vars.JWT_PRIVATE_KEY = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .trimEnd()
    .replace(/\n/g, " ");
  vars.JWKS = JSON.stringify({
    keys: [{ use: "sig", alg: "RS256", ...publicKey.export({ format: "jwk" }) }],
  });
}
for (const [name, value] of Object.entries(vars)) convex("env", "set", "--", name, value);
console.log("Local backend ready. Start the app with: pnpm dev");
