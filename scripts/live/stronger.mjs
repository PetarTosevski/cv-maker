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

// Each answer goes to the questions it fits; the rest are left blank, as "I don't know".
const LINES = [
  {
    language: "en",
    title: "QA Engineer",
    text: "Handled nightly tests",
    answers: [
      [/how many|roughly/i, "about 300"],
      [
        /who|yours|someone else/i,
        "a colleague from devops looked after the servers, I fixed the tests",
      ],
      [/fail|pass|morning/i, "a few failed most nights"],
    ],
  },
  {
    language: "mk",
    title: "Шеф на сала",
    text: "Ги распоредував смените",
    // Says that something changed, but not who changed it: the line must not claim it.
    answers: [
      [/колку (луѓе|вработени|келнери)/i, "околу 12 келнери"],
      [/откаже|замен|промен/i, "порано имаше многу замени, сега ретко"],
    ],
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
  let state = await settled();
  while (state.kind === "asking") {
    const given = state.questions.map(({ id, question }) => {
      const answer = answers.find(([about]) => about.test(question))?.[1] ?? "";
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
