// The whole way for someone without a CV, with the real Claude API: a story in
// Macedonian, questions, answers, then one CV in each writing style. Costs a
// little money, so nothing runs it by itself. Run it after changing the story,
// question or style prompts:
//
//   pnpm dev   (in another terminal; it also prints the tokens used)
//   pnpm test:live:questions
import console from "node:console";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { api, signIn } from "./sign-in.mjs";

const STORY = `Се викам Марко Илиев и живеам во Битола. Од 2020 работам како шеф на сала во ресторан Корзо. Таму ги распоредувам смените на келнерите, го средив и системот за резервации па сега има помалку грешки, и обучувам нови келнери. Пред тоа од 2016 до 2019 бев келнер во хотел Епинал, служев гости и помагав при организирање свадби. Завршив угостителско училиште во Битола во 2015. Добро зборувам англиски и користам Excel.`;
// Answers as a person might give them, by a word in the line asked about.
const ANSWERS = [
  ["смените", "околу 12 келнери"],
  ["резервации", "претходно имаше околу 10 грешки неделно, сега 2"],
  ["обучувам", "15 досега"],
  ["свадби", "околу 20 свадби годишно"],
  ["гости", "околу 80 гости на ден"],
];
const POSTING = `Restaurant Manager
The Old Mill, Leeds
You will run a busy restaurant floor. You need experience managing a team of waiting staff, planning rotas, training new staff and improving how a restaurant runs. Experience with events is a plus. You must hold a UK food hygiene certificate.`;

const client = await signIn();
async function until(read, isDone) {
  for (;;) {
    const value = await read();
    if (isDone(value)) return value;
    await sleep(700);
  }
}

await client.mutation(api.imports.tell, { requestId: randomUUID(), story: STORY });
const { id, state } = await until(
  () => client.query(api.imports.current, {}),
  (current) => current.state.kind !== "reading",
);
if (state.kind === "failed") throw new Error(state.code);
console.log("=== STORY");
for (const { details, statements } of state.proposal.entries) {
  console.log(JSON.stringify(details));
  for (const { text } of statements) console.log(`  - ${text}`);
}
console.log("Contact:", state.proposal.contact?.details, "Left out:", state.proposal.leftOut);
await client.mutation(api.imports.accept, {
  id,
  contact: true,
  entries: state.proposal.entries.map(({ details, statements }, index) => ({
    index,
    draft: { details, statements: statements.map(({ text }) => text) },
  })),
});

await client.mutation(api.questions.start, { language: "mk" });
const asked = await until(
  () => client.query(api.questions.get, {}),
  (current) => current.state.kind !== "working",
);
console.log("\n=== QUESTIONS", asked.state.kind);
const { entries } = await client.query(api.profile.get, {});
const lines = new Map(entries.flatMap(({ entry }) => entry.statements.map((s) => [s.id, s.text])));
for (const { id: questionId, statementId, question } of asked.questions) {
  const line = lines.get(statementId);
  const answer = ANSWERS.find(([word]) => line.toLowerCase().includes(word))?.[1];
  console.log(`${line}\n  ? ${question}\n  > ${answer ?? "(skipped)"}`);
  if (answer) await client.mutation(api.questions.answer, { questionId, answer });
  else await client.mutation(api.questions.skip, { questionId });
}

await client.mutation(api.targets.add, {
  requestId: randomUUID(),
  country: "GB",
  cvLanguage: "en",
  inputs: [{ kind: "posting", text: POSTING }],
});
const [target] = await until(
  () => client.query(api.targets.list, {}),
  ([first]) => first.state.kind !== "reading",
);
const read = () => client.query(api.cvs.get, { targetId: target.id });
const finished = (cv) => cv.state.kind !== "working";
await client.mutation(api.cvs.make, { targetId: target.id });
let cv = await until(read, finished);
for (const style of ["auto", "xyz", "car"]) {
  if (style !== "auto") {
    await client.mutation(api.cvs.setStyle, { id: cv.id, style });
    cv = await until(read, finished);
  }
  console.log(`\n=== STYLE ${style} ${cv.state.kind === "failed" ? cv.state.code : ""}`);
  if (style === "auto") console.log(cv.cv.document.summary?.text);
  for (const { items, inline } of cv.cv.document.sections) {
    if (inline) continue;
    for (const { title, place, dates, statements } of items) {
      console.log(`${title}, ${place} (${dates})`);
      for (const { text } of statements) console.log(`  - ${text}`);
    }
  }
  for (const { worded } of cv.cv.wording.statements) {
    if (worded.status !== "reworded") {
      console.log(`  ${worded.status.toUpperCase()}: ${worded.text} [${worded.added ?? ""}]`);
    }
  }
}
const textOf = new Map(cv.brief.requirements.map((r) => [r.id, r.text]));
console.log(
  "\nNOT SHOWN:",
  cv.cv.plan.unmetIds.map((r) => textOf.get(r)),
);
console.log(
  "PARTLY:",
  cv.cv.plan.partlyIds.map((r) => textOf.get(r)),
);
process.exitCode = cv.state.kind === "ready" ? 0 : 1;
