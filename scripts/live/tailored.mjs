// Makes two CVs from a made-up profile with the real Claude API and prints
// them with their reasons. Costs a little money, so nothing runs it by itself.
// Run it after changing the tailoring prompts, the rules or the model:
//
//   pnpm dev   (in another terminal; it also prints the tokens used)
//   pnpm test:live:tailored
import console from "node:console";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { api, signIn } from "./sign-in.mjs";

const job = (title, employer, start, end, statements) => ({
  details: { kind: "job", title, employer, start, ...(end ? { end } : { current: true }) },
  statements,
});
const PROFILE = [
  job("Специјалист за маркетинг", "Вардар Фудс", "2021-03", null, [
    "Ги водев социјалните мрежи и го зголемив бројот на следачи од 2.000 на 9.500",
    "Помагав при планирање на четири промоции на нови производи",
    "Пишував месечни извештаи во Google Analytics",
  ]),
  job("Возач на комбе", "Брза Пошта", "2019-06", "2021-02", ["Доставував пратки низ Скопје"]),
  job("Продавач", "Книжарница Буква", "2016-01", "2019-05", [
    "Работев со клиенти и обучив двајца нови колеги",
    "Го водев магацинот и ги нарачував книгите",
  ]),
  job("Кучешетач", "Самостојно", "2017-01", "2018-12", ["Прошетував кучиња"]),
  {
    details: {
      kind: "education",
      qualification: "Диплома по економија",
      institution: "Универзитет „Св. Кирил и Методиј“",
      start: "2013",
      end: "2017",
    },
    statements: [],
  },
  ...["Google Analytics", "Canva", "пишување текстови"].map((name) => ({
    details: { kind: "skill", name },
    statements: [],
  })),
  { details: { kind: "language", name: "македонски", level: "native" }, statements: [] },
  { details: { kind: "language", name: "англиски", level: "C1" }, statements: [] },
];

const MARKETING = `Digital Marketing Manager
Lipa Tea Company, Manchester
What you need:
- At least 3 years of experience in digital marketing
- Experience leading a marketing team
- Confident use of Google Analytics
- Excellent written English
It's a plus if you have worked in food or drink.`;
const SHOP = `Раководител на продавница
Книжарница Лист, Скопје
Бараме лице со искуство во продажба и работа со клиенти, кое знае да води магацин и да обучува вработени.
Возачка дозвола Б категорија е предност.`;

const client = await signIn();
await client.mutation(api.profile.saveContact, {
  contact: { fullName: "Елена Маркова", email: "elena.markova@example.com", location: "Скопје" },
});
for (const draft of PROFILE) {
  await client.mutation(api.profile.addEntry, { requestId: randomUUID(), draft });
}
const add = (country, cvLanguage, text) =>
  client.mutation(api.targets.add, {
    requestId: randomUUID(),
    country,
    cvLanguage,
    inputs: [{ kind: "posting", text }],
  });
await add("GB", "en", MARKETING);
await add("MK", "mk", SHOP);

async function until(read, isDone) {
  for (;;) {
    const value = await read();
    if (isDone(value)) return value;
    await sleep(700);
  }
}
const targets = await until(
  () => client.query(api.targets.list, {}),
  (list) => list.every(({ state }) => state.kind !== "reading"),
);

async function makeCv({ id: targetId }) {
  const started = Date.now();
  await client.mutation(api.cvs.make, { targetId });
  const result = await until(
    () => client.query(api.cvs.get, { targetId }),
    ({ state }) => state.kind !== "working",
  );
  return { ...result, seconds: Math.round((Date.now() - started) / 1000) };
}

let failed = false;
for (const { state, cv, brief, snapshot, seconds } of await Promise.all(targets.map(makeCv))) {
  console.log(`\n================ ${brief.title} (${seconds} s)`);
  if (state.kind !== "ready") {
    failed = true;
    console.log(`FAILED: ${state.code}`);
    continue;
  }
  const { document, plan, wording } = cv;
  console.log(`${document.name} | ${document.contact.join(" | ")}`);
  if (document.summary) console.log(document.summary.text);
  for (const { title, inline, items } of document.sections) {
    console.log(`\n${title}`);
    if (inline) console.log(`  ${items.map((item) => item.title).join(", ")}`);
    else {
      for (const item of items) {
        console.log(`  ${item.title}, ${item.place} (${item.dates})`);
        for (const { text } of item.statements) console.log(`    - ${text}`);
      }
    }
  }
  const textOf = new Map(brief.requirements.map(({ id, text }) => [id, text]));
  console.log("\nWHY");
  for (const { entryId, decision, reason } of plan.items) {
    const { details } = snapshot.entries.find(({ id }) => id === entryId).entry;
    const about = (reason.requirementIds ?? []).map((id) => textOf.get(id)).join("; ");
    const name = details.title ?? details.qualification ?? details.name;
    console.log(`  ${decision.padEnd(7)} ${name}: ${reason.kind} ${reason.months ?? ""} ${about}`);
  }
  console.log(`NOT SHOWN: ${plan.unmetIds.map((id) => textOf.get(id)).join("; ") || "nothing"}`);
  const texts = [
    ...(wording.summary ? [wording.summary] : []),
    ...wording.headings.flatMap(({ title, place, location }) => [title, place, location]),
    ...wording.statements.map(({ worded }) => worded),
  ];
  for (const worded of texts) {
    if (worded?.status === "check") console.log(`CHECK: ${worded.text} [${worded.added}]`);
  }
}
process.exitCode = failed ? 1 : 0;
