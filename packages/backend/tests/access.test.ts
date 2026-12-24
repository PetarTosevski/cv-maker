/** Every function the browser can call must refuse a caller who is not signed in. */
import { makeFunctionReference } from "convex/server";
import { expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, modules, signedInAs } from "./setup";

/** Valid arguments for each public function. A new one must be added here. */
function publicArgs(
  id: Id<"profileEntries">,
  importId: Id<"cvImports">,
): Record<string, Record<string, unknown>> {
  const draft = { details: { kind: "skill", name: "TypeScript" }, statements: [] };
  return {
    "users:me": {},
    "profile:get": {},
    "profile:saveContact": { contact: { fullName: "Ana" } },
    "profile:addEntry": { requestId: "r1", draft },
    "profile:updateEntry": { id, draft },
    "profile:deleteEntry": { id },
    "imports:current": {},
    "imports:upload": { requestId: "r1", file: new ArrayBuffer(8) },
    "imports:accept": { id: importId, contact: false, entries: [] },
    "imports:discard": { id: importId },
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
    Object.keys(publicArgs("" as Id<"profileEntries">, "" as Id<"cvImports">)).sort(),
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
  const args = publicArgs(id, importId);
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
  expect(await as.query(api.users.me, {})).toEqual({ email: null });
});
