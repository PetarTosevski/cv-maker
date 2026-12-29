/** The import rules around the reader. Reading itself is tested in cv-import and ai-claude. */
import { checkReading, fromCv } from "@cv/core";
import { sampleCvText, sampleReading, SequentialIds } from "@cv/core/fakes";
import type { Entry, EntryDraft } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled reader stays scheduled; each test finishes the import itself.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const file = () => new TextEncoder().encode("%PDF- pretend").buffer;
const storedFiles = (t: TestBackend) =>
  t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
const draftOf = ({ details, statements }: Entry): EntryDraft => ({
  details,
  statements: statements.map(({ text }) => text),
});

async function uploaded(t: TestBackend) {
  const { as, userId } = await signedInAs(t);
  await as.action(api.imports.upload, { requestId: "r1", file: file() });
  const id = (await as.query(api.imports.current, {}))!.id;
  return { as, id, userId };
}

async function ready(t: TestBackend, id: Id<"cvImports">) {
  const proposal = checkReading(sampleReading, sampleCvText, fromCv(id), new SequentialIds());
  await t.mutation(internal.imports.finish, { id, result: { kind: "ready", proposal } });
  return proposal;
}

it("adds only what the user kept, and marks their corrections as their own", async () => {
  const t = makeTest();
  const { as, id } = await uploaded(t);
  expect((await as.query(api.imports.current, {}))?.state).toEqual({ kind: "reading" });
  const { entries } = await ready(t, id);
  expect(await storedFiles(t)).toBe(0);
  expect((await as.query(api.profile.get, {})).entries).toEqual([]);

  const first = draftOf(entries[0]!);
  await as.mutation(api.imports.accept, {
    id,
    contact: true,
    entries: [
      { index: 0, draft: { ...first, statements: [first.statements[0]!, "Led the launches"] } },
      { index: 1, draft: draftOf(entries[1]!) },
    ],
  });
  const profile = await as.query(api.profile.get, {});
  expect(profile.contact?.fullName).toBe("Elena Markova");
  expect(profile.entries).toHaveLength(2);
  expect(profile.entries[0]?.entry.statements.map(({ sources }) => sources[0]?.kind)).toEqual([
    "cv",
    "typed",
  ]);
  expect(await as.query(api.imports.current, {})).toBeNull();
});

it("a double click reads and pays for a CV once", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  const args = { requestId: "same", file: file() };
  await Promise.all([as.action(api.imports.upload, args), as.action(api.imports.upload, args)]);
  expect(await storedFiles(t)).toBe(1);
  const scheduled = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  expect(scheduled).toHaveLength(1);
});

it("allows ten imports a day and keeps no refused file", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  for (let n = 0; n < 10; n++) {
    await as.action(api.imports.upload, { requestId: `r${n}`, file: file() });
    const { id } = (await as.query(api.imports.current, {}))!;
    await t.mutation(internal.imports.finish, {
      id,
      result: { kind: "failed", code: "FILE_HAS_NO_TEXT" },
    });
  }
  await expect(
    as.action(api.imports.upload, { requestId: "one more", file: file() }),
  ).rejects.toSatisfy(refusedWith("IMPORT_LIMIT"));
  expect(await storedFiles(t)).toBe(0);
});

it("puts no daily limit on the owner's own account", async () => {
  vi.stubEnv("UNLIMITED_EMAILS", "someone@example.com, Owner@Example.com");
  const t = makeTest();
  const { as, userId } = await signedInAs(t);
  await t.run((ctx) => ctx.db.patch("users", userId, { email: "owner@example.com" }));
  for (let n = 0; n < 11; n++) {
    await as.action(api.imports.upload, { requestId: `r${n}`, file: file() });
    const { id } = (await as.query(api.imports.current, {}))!;
    await t.mutation(internal.imports.finish, {
      id,
      result: { kind: "failed", code: "FILE_HAS_NO_TEXT" },
    });
  }
  expect(await as.query(api.imports.current, {})).not.toBeNull();
});

it("nobody can accept or discard another user's import", async () => {
  const t = makeTest();
  const { id } = await uploaded(t);
  await ready(t, id);
  const { as: bo } = await signedInAs(t);
  expect(await bo.query(api.imports.current, {})).toBeNull();
  const notFound = refusedWith("IMPORT_NOT_FOUND");
  await expect(
    bo.mutation(api.imports.accept, { id, contact: true, entries: [] }),
  ).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.imports.discard, { id })).rejects.toSatisfy(notFound);
});

it("ends a stuck import and forgets an old one", async () => {
  const t = makeTest();
  const { as } = await uploaded(t);
  vi.advanceTimersByTime(11 * 60_000);
  await t.mutation(internal.imports.cleanUp, {});
  expect((await as.query(api.imports.current, {}))?.state).toEqual({
    kind: "failed",
    code: "IMPORT_FAILED",
  });
  expect(await storedFiles(t)).toBe(0);
  vi.advanceTimersByTime(8 * 24 * 60 * 60_000);
  await t.mutation(internal.imports.cleanUp, {});
  expect(await as.query(api.imports.current, {})).toBeNull();
});

it("reads what someone writes about themselves the same way, with no file", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.imports.tell, { requestId: "s1", story: sampleCvText });
  const { id, state } = (await as.query(api.imports.current, {}))!;
  expect(state).toEqual({ kind: "reading" });
  expect(await t.query(internal.imports.toRead, { id })).toEqual({
    story: sampleCvText,
    scripted: false,
  });
  await ready(t, id);
  expect((await as.query(api.imports.current, {}))?.state.kind).toBe("ready");
});
