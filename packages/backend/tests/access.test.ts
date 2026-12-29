/** Every function the browser can call must refuse a caller who is not signed in. */
import { makeFunctionReference } from "convex/server";
import { expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, modules, signedInAs } from "./setup";

// Loads every backend module, the PDF, Word and AI libraries included.
vi.setConfig({ testTimeout: 30_000 });

interface Ids {
  entry: Id<"profileEntries">;
  cvImport: Id<"cvImports">;
  target: Id<"targets">;
  cv: Id<"tailoredCvs">;
}

/** Valid arguments for each public function. A new one must be added here. */
function publicArgs(ids: Ids): Record<string, Record<string, unknown>> {
  const draft = { details: { kind: "skill", name: "TypeScript" }, statements: [] };
  const settings = { country: "GB", cvLanguage: "en" };
  return {
    "users:me": {},
    "usage:recent": {},
    "usage:today": {},
    "letters:get": { cvId: ids.cv },
    "letters:write": { cvId: ids.cv },
    "letters:save": { cvId: ids.cv, text: "Dear team," },
    "letters:confirm": { cvId: ids.cv },
    "account:exportProfile": {},
    "account:exportCvs": { cursor: null },
    "account:remove": { email: "ana@example.com" },
    "profile:get": {},
    "profile:saveContact": { contact: { fullName: "Ana" } },
    "profile:addEntry": { requestId: "r1", draft },
    "profile:updateEntry": { id: ids.entry, draft },
    "profile:deleteEntry": { id: ids.entry },
    "imports:current": {},
    "imports:upload": { requestId: "r1", file: new ArrayBuffer(8) },
    "imports:tell": { requestId: "r1", story: "I sold books." },
    "imports:accept": { id: ids.cvImport, contact: false, entries: [] },
    "imports:discard": { id: ids.cvImport },
    "jobSearch:run": { search: { what: "cook", place: { country: "GB" }, page: 1 } },
    "targets:setStatus": { id: ids.target, status: "applied" },
    "postingLink:add": {
      requestId: "r1",
      country: "GB",
      cvLanguage: "en",
      link: "https://jobs.example.com/1",
    },
    "questions:get": {},
    "questions:start": { language: "en" },
    "questions:answer": { questionId: "x", answer: "12" },
    "questions:skip": { questionId: "x" },
    "interviews:get": {},
    "interviews:start": { entryId: "x", statementId: "x", cvId: null, language: "en" },
    "interviews:answer": { answers: [] },
    "interviews:retry": {},
    "interviews:settle": { text: null },
    "interviews:cancel": {},
    "targets:list": {},
    "targets:add": { requestId: "r1", ...settings, inputs: [{ kind: "title", title: "Buyer" }] },
    "targets:retry": { id: ids.target },
    "targets:edit": {
      id: ids.target,
      ...settings,
      edit: { title: "Buyer", must: [], nice: [], duty: [], trait: [] },
    },
    "targets:remove": { id: ids.target },
    "cvs:states": {},
    "cvs:get": { targetId: "x" },
    "cvs:make": { targetId: ids.target },
    "cvs:decide": { id: ids.cv, entryId: "x", decision: null },
    "cvs:setLayout": { id: ids.cv, layout: "hybrid" },
    "cvs:setExtras": {
      id: ids.cv,
      extras: { photo: true, birthDate: false, privacyLine: false },
    },
    "photo:get": {},
    "photo:save": { jpeg: new ArrayBuffer(8) },
    "photo:remove": {},
    "cvs:setStyle": { id: ids.cv, style: "xyz" },
    "cvs:reword": { id: ids.cv, part: { kind: "summary" }, change: { kind: "original" } },
  };
}

type Registered = { isPublic?: boolean; isQuery?: boolean; isMutation?: boolean };

async function publicFunctions(): Promise<Map<string, Registered>> {
  const found = new Map<string, Registered>();
  for (const [path, load] of Object.entries(modules)) {
    // auth.ts is the sign-in itself, which has to be open. Config files hold no functions.
    if (/_generated|\.config\.ts$|\/auth\.ts$/.test(path)) continue;
    const name = path.replace("../convex/", "").replace(/\.ts$/, "");
    for (const [key, value] of Object.entries((await load()) as Record<string, unknown>)) {
      if (typeof value !== "function") continue;
      const fn = value as Registered;
      if (fn.isPublic) found.set(`${name}:${key}`, fn);
    }
  }
  return found;
}

it("lists every public function", async () => {
  expect([...(await publicFunctions()).keys()].sort()).toEqual(
    Object.keys(publicArgs({} as Ids)).sort(),
  );
});

it("refuses every public function to a signed-out caller", async () => {
  const t = makeTest();
  const { as, userId } = await signedInAs(t);
  const id = await as.mutation(api.profile.addEntry, {
    requestId: "r0",
    draft: { details: { kind: "skill", name: "Sewing" }, statements: [] },
  });
  const importId = await t.run((ctx) =>
    ctx.db.insert("cvImports", {
      ownerId: userId,
      schemaVersion: 1,
      requestId: "r0",
      state: { kind: "failed", code: "IMPORT_FAILED" },
    }),
  );
  const target = await t.run((ctx) =>
    ctx.db.insert("targets", {
      ownerId: userId,
      schemaVersion: 1,
      requestId: "r0",
      country: "GB",
      cvLanguage: "en",
      input: { kind: "title", title: "Buyer" },
      attempt: 1,
      state: { kind: "failed", code: "TARGET_FAILED" },
    }),
  );
  const cv = await t.run((ctx) =>
    ctx.db.insert("tailoredCvs", {
      ownerId: userId,
      targetId: target,
      schemaVersion: 1,
      snapshot: { contact: null, entries: [] },
      country: "GB",
      cvLanguage: "en",
      brief: { title: "Buyer", requirements: [] },
      madeOn: "2026-12-25",
      matches: null,
      overrides: [],
      wording: null,
      attempt: 1,
      state: { kind: "failed", code: "TAILOR_FAILED" },
    }),
  );
  const args = publicArgs({ entry: id, cvImport: importId, target, cv });
  for (const [name, fn] of await publicFunctions()) {
    const call = fn.isQuery
      ? t.query(makeFunctionReference<"query">(name), args[name] ?? {})
      : fn.isMutation
        ? t.mutation(makeFunctionReference<"mutation">(name), args[name] ?? {})
        : t.action(makeFunctionReference<"action">(name), args[name] ?? {});
    await expect(call, name).rejects.toSatisfy((e) => errorCode(e) === "NOT_SIGNED_IN");
  }
});

it("answers a signed-in caller about their own account", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  expect(await as.query(api.users.me, {})).toEqual({ email: null, owner: false });
});
