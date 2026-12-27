// "Make this stronger" on two made-up lines, with the real Claude API. Costs a
// little money, so nothing runs it by itself. Run it after changing its prompts:
//
//   pnpm dev   (in another terminal; it also prints the tokens used)
//   pnpm test:live:stronger
import console from "node:console";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { api, signIn } from "./sign-in.mjs";

const LINES = [
  {
    language: "en",
    title: "QA Engineer",
    text: "Handled nightly tests",
    // In this order, whatever is asked: some facts, one "not me", then nothing.
    answers: ["about 300", "a colleague from devops looked after the servers", "", "every night"],
  },
  {
    language: "mk",
    title: "Шеф на сала",
    text: "Ги распоредував смените",
    answers: ["околу 12 келнери", "", "порано имаше многу замени, сега ретко", ""],
  },
];

const client = await signIn();
async function settled() {
  for (;;) {
    const interview = await client.query(api.interviews.get, {});
    if (interview.state.kind !== "working") return interview.state;
    await sleep(700);
  }
}

for (const { language, title, text, answers } of LINES) {
  const draft = { details: { kind: "job", title }, statements: [text] };
  const entryId = await client.mutation(api.profile.addEntry, { requestId: randomUUID(), draft });
  const { entries } = await client.query(api.profile.get, {});
  const statementId = entries.find(({ id }) => id === entryId).entry.statements[0].id;
  await client.mutation(api.interviews.start, { entryId, statementId, cvId: null, language });
  console.log(`\n=== ${text}`);
  const left = [...answers];
  let state = await settled();
  while (state.kind === "asking") {
    const given = state.questions.map(({ id, question }) => {
      const answer = left.shift() ?? "";
      console.log(`  ? ${question}\n  > ${answer || "(doesn't know)"}`);
      return { id, answer };
    });
    await client.mutation(api.interviews.answer, { answers: given });
    state = await settled();
  }
  console.log("  =", state.text ?? state.code ?? state.kind, state.added ? `[${state.added}]` : "");
  if (state.kind === "failed") process.exitCode = 1;
  await client.mutation(api.interviews.cancel, {});
}
