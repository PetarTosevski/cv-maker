import type { EntryDraft } from "@cv/protocol";
import { expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs } from "./setup";

const job = (title = "Developer", statements: string[] = []): EntryDraft => ({
  details: { kind: "job", title, employer: "Acme", start: "2020-01", current: true },
  statements,
});

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;

it("adds, changes and deletes an entry, keeping untouched statements", async () => {
  const { as } = await signedInAs(makeTest());
  const id = await as.mutation(api.profile.addEntry, {
    requestId: "r1",
    draft: job("Developer", ["Built the shop", "Helped the team"]),
  });
  const before = (await as.query(api.profile.get, {})).entries[0]!.entry;
  expect(before.sources).toEqual([{ kind: "typed" }]);

  await as.mutation(api.profile.updateEntry, {
    id,
    draft: job("Lead Developer", ["Built the shop"]),
  });
  const after = (await as.query(api.profile.get, {})).entries[0]!.entry;
  expect(after.details).toMatchObject({ title: "Lead Developer" });
  expect(after.statements).toEqual([before.statements[0]]);

  await as.mutation(api.profile.deleteEntry, { id });
  expect((await as.query(api.profile.get, {})).entries).toEqual([]);
});

it("a double click adds an entry once", async () => {
  const { as } = await signedInAs(makeTest());
  const add = { requestId: "same", draft: job() };
  const [first, second] = await Promise.all([
    as.mutation(api.profile.addEntry, add),
    as.mutation(api.profile.addEntry, add),
  ]);
  expect(second).toBe(first);
  expect((await as.query(api.profile.get, {})).entries).toHaveLength(1);
});

it("one user can't see, change or delete another user's profile", async () => {
  const t = makeTest();
  const ana = await signedInAs(t);
  const bo = await signedInAs(t);
  await ana.as.mutation(api.profile.saveContact, { contact: { fullName: "Ana" } });
  const id = await ana.as.mutation(api.profile.addEntry, { requestId: "r1", draft: job() });

  expect(await bo.as.query(api.profile.get, {})).toEqual({ contact: null, entries: [] });
  const notFound = refusedWith("ENTRY_NOT_FOUND");
  await expect(bo.as.mutation(api.profile.deleteEntry, { id })).rejects.toSatisfy(notFound);
  await expect(
    bo.as.mutation(api.profile.updateEntry, { id, draft: job("Hacked") }),
  ).rejects.toSatisfy(notFound);
  // The same request id from another account is a different request.
  await bo.as.mutation(api.profile.addEntry, { requestId: "r1", draft: job("Bo's job") });
  expect((await ana.as.query(api.profile.get, {})).entries).toHaveLength(1);
});

it("refuses details that make no sense", async () => {
  const { as } = await signedInAs(makeTest());
  const draft = job();
  const backwards: EntryDraft = {
    ...draft,
    details: { ...draft.details, start: "2021", end: "2019" } as EntryDraft["details"],
  };
  await expect(
    as.mutation(api.profile.addEntry, { requestId: "r1", draft: backwards }),
  ).rejects.toSatisfy(refusedWith("PROFILE_INVALID"));
});

it("keeps one set of contact details, the latest", async () => {
  const { as } = await signedInAs(makeTest());
  await as.mutation(api.profile.saveContact, {
    contact: { fullName: "Ana", phone: "+389 70 000 000" },
  });
  await as.mutation(api.profile.saveContact, { contact: { fullName: "Ана" } });
  expect((await as.query(api.profile.get, {})).contact).toEqual({ fullName: "Ана" });
});
