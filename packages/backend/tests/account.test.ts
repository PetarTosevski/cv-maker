import type { EntryDraft } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id, TableNames } from "../convex/_generated/dataModel";
import { OWNED_TABLES } from "../convex/lib/ownedTables";
import schema from "../convex/schema";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// Fills a whole account, often while the browser tests run beside it.
vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 1]).buffer;
const skill = (name: string): EntryDraft => ({ details: { kind: "skill", name }, statements: [] });
const uk = { country: "GB", cvLanguage: "en" } as const;

/** An account with something in every table. */
async function fullAccount(t: TestBackend, email: string) {
  const { as, userId } = await signedInAs(t);
  await t.run(async (ctx) => {
    await ctx.db.patch("users", userId, { email });
    const accountId = await ctx.db.insert("authAccounts", {
      userId,
      provider: "email-code",
      providerAccountId: email,
    });
    await ctx.db.insert("authVerificationCodes", {
      accountId,
      provider: "email-code",
      code: "hash",
      expirationTime: 0,
    });
    const sessionId = await ctx.db.insert("authSessions", { userId, expirationTime: 0 });
    await ctx.db.insert("authRefreshTokens", { sessionId, expirationTime: 0 });
    await ctx.db.insert("tailoredCvs", {
      ownerId: userId,
      targetId: await ctx.db.insert("targets", {
        ownerId: userId,
        schemaVersion: 1,
        requestId: "t",
        ...uk,
        input: { kind: "title", title: "Buyer" },
        attempt: 1,
        state: { kind: "ready", brief: { title: "Buyer", requirements: [] } },
      }),
      schemaVersion: 1,
      snapshot: { contact: { fullName: "Ana" }, entries: [] },
      ...uk,
      brief: { title: "Buyer", requirements: [] },
      madeOn: "2026-12-26",
      matches: [],
      overrides: [],
      wording: { summary: null, headings: [], statements: [] },
      attempt: 1,
      state: { kind: "ready" },
    });
    await ctx.db.insert("lineInterviews", {
      ownerId: userId,
      schemaVersion: 1,
      entryId: "e",
      statementId: "s",
      cvId: null,
      language: "en",
      asked: [],
      rounds: 0,
      attempt: 1,
      state: { kind: "nothing" },
    });
    await ctx.db.insert("profileQuestions", {
      ownerId: userId,
      schemaVersion: 1,
      language: "en",
      questions: [],
      skipped: [],
      attempt: 1,
      state: { kind: "ready" },
    });
  });
  for (let n = 0; n < 45; n++) {
    await as.mutation(api.profile.addEntry, { requestId: `r${n}`, draft: skill(`Skill ${n}`) });
  }
  await as.mutation(api.profile.saveContact, { contact: { fullName: "Ana" } });
  await as.mutation(api.photo.save, { jpeg });
  const file = new TextEncoder().encode("%PDF- pretend").buffer;
  await as.action(api.imports.upload, { requestId: "i1", file });
  return { as, userId };
}

async function purge(t: TestBackend, ownerId: Id<"users">) {
  for (let n = 0; n < 5; n++) await t.mutation(internal.account.purge, { ownerId });
}

const countOf = (t: TestBackend, table: TableNames) =>
  t.run(async (ctx) => (await ctx.db.query(table).collect()).length);

it("knows every table that belongs to a user", () => {
  const owned = Object.entries(schema.tables)
    .filter(([, table]) => "ownerId" in (table.validator as { fields?: object }).fields!)
    .map(([name]) => name);
  expect([...OWNED_TABLES].sort()).toEqual(owned.sort());
});

it("deletes everything of one user, and nothing of another", async () => {
  const t = makeTest();
  const ana = await fullAccount(t, "ana@example.com");
  await fullAccount(t, "bo@example.com");
  const tables = Object.keys(schema.tables) as TableNames[];
  const before = new Map<string, number>();
  for (const table of tables) before.set(table, await countOf(t, table));

  await ana.as.mutation(api.account.remove, { email: " Ana@example.com " });
  await purge(t, ana.userId);
  for (const table of tables) {
    const had = before.get(table)!;
    expect(await countOf(t, table), table).toBe(had / 2);
  }
  const files = await t.run(async (ctx) => ctx.db.system.query("_storage").collect());
  expect(files).toHaveLength(1);
});

it("a page that is still signed in can't bring a deleted account back", async () => {
  const t = makeTest();
  const { as } = await fullAccount(t, "ana@example.com");
  await as.mutation(api.account.remove, { email: "ana@example.com" });
  const signedOut = refusedWith("NOT_SIGNED_IN");
  await expect(
    as.mutation(api.profile.addEntry, { requestId: "late", draft: skill("Late") }),
  ).rejects.toSatisfy(signedOut);
  await expect(as.action(api.imports.upload, { requestId: "late", file: jpeg })).rejects.toSatisfy(
    signedOut,
  );
});

it("asks for the right address first", async () => {
  const t = makeTest();
  const { as } = await fullAccount(t, "ana@example.com");
  await expect(as.mutation(api.account.remove, { email: "bo@example.com" })).rejects.toSatisfy(
    refusedWith("EMAIL_DIFFERENT"),
  );
  expect((await as.query(api.profile.get, {})).entries).toHaveLength(45);
});

it("hands over everything it keeps", async () => {
  const { as } = await fullAccount(makeTest(), "ana@example.com");
  const data = await as.query(api.account.exportProfile, {});
  expect(data).toMatchObject({
    email: "ana@example.com",
    contact: { fullName: "Ana" },
    jobs: [{ input: { title: "Buyer" } }],
  });
  expect(data.entries).toHaveLength(45);
  expect(data.photo?.byteLength).toBe(4);
  const { cvs, isDone } = await as.query(api.account.exportCvs, { cursor: null });
  expect(isDone).toBe(true);
  expect(cvs).toMatchObject([{ job: "Buyer", document: { name: "Ana" } }]);
});
