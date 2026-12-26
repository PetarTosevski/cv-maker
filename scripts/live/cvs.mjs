// Imports the made-up sample CVs through the real Claude API and shows the
// result. Costs a little money, so nothing runs it by itself. Run it after
// changing the prompt, the model or the CvReading schema:
//
//   pnpm dev   (in another terminal; it also prints the tokens used)
//   pnpm test:live:cvs                  all of them
//   pnpm test:live:cvs academic.docx    only this one
import console from "node:console";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { URL } from "node:url";
import { api, signIn } from "./sign-in.mjs";

const file = (path) => readFileSync(new URL(`../../packages/${path}`, import.meta.url));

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

/** How many entries each sample has. */
const SAMPLES = {
  // Two jobs, one degree, three skills and two languages.
  "english.pdf": 8,
  "english.docx": 8,
  "macedonian.pdf": 8,
  "macedonian.docx": 8,
  // One degree, one job, two publications and two languages.
  "academic.docx": 6,
};
// Names given on the command line run only those, which costs less.
const wanted = process.argv.slice(2);
const samples = Object.keys(SAMPLES).filter((name) => wanted.length === 0 || wanted.includes(name));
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
  if (entries.length !== SAMPLES[name] || leftOut.length > 0) failed = true;
}
console.log(failed ? "\nNot as expected." : "\nAll as expected.");
process.exitCode = failed ? 1 : 0;
