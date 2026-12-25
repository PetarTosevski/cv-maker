// Imports the made-up sample CVs through the real Claude API and shows the
// result. Costs a little money, so nothing runs it by itself. Run it after
// changing the prompt, the model or the CvReading schema:
//
//   pnpm dev   (in another terminal; it also prints the tokens used)
//   pnpm test:live
import console from "node:console";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { URL, URLSearchParams } from "node:url";

const require = createRequire(new URL("../packages/backend/package.json", import.meta.url));
const { ConvexHttpClient } = require("convex/browser");
const { anyApi: api } = require("convex/server");

const file = (path) => readFileSync(new URL(`../packages/${path}`, import.meta.url));
const env = Object.fromEntries(
  file("backend/.env.test.local")
    .toString()
    .split("\n")
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => line.split(/=(.*)/).slice(0, 2)),
);

async function signIn() {
  // Not example.com: that address gets the scripted answer.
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

async function importSample(name) {
  const client = await signIn();
  const started = Date.now();
  const bytes = new Uint8Array(file(`cv-import/fixtures/${name}`));
  await client.action(api.imports.upload, { requestId: randomUUID(), file: bytes.buffer });
  for (;;) {
    const current = await client.query(api.imports.current, {});
    if (current.state.kind !== "reading") {
      await client.mutation(api.imports.discard, { id: current.id });
      return { name, seconds: Math.round((Date.now() - started) / 1000), state: current.state };
    }
    await sleep(500);
  }
}

const samples = ["english.pdf", "english.docx", "macedonian.pdf", "macedonian.docx"];
let failed = false;
for (const { name, seconds, state } of await Promise.all(samples.map(importSample))) {
  console.log(`\n=== ${name} (${seconds} s)`);
  if (state.kind === "failed") {
    failed = true;
    console.log(`FAILED: ${state.code}`);
    continue;
  }
  const { contact, entries, leftOut } = state.proposal;
  console.log(contact?.details);
  for (const { details, statements } of entries) {
    console.log(details);
    for (const { text } of statements) console.log(`  - ${text}`);
  }
  console.log("Left out:", leftOut);
  // Every sample has two jobs, one degree, three skills and two languages.
  if (entries.length !== 8 || leftOut.length > 0) failed = true;
}
console.log(failed ? "\nNot as expected." : "\nAll as expected.");
process.exitCode = failed ? 1 : 0;
