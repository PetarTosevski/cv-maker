import { afterEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs } from "./setup";

const search = { what: "cook", place: { country: "GB" as const }, page: 1 };
const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Stands in for the network and counts the requests. */
function stubAdzuna() {
  vi.stubEnv("ADZUNA_APP_ID", "id");
  vi.stubEnv("ADZUNA_APP_KEY", "key");
  const send = vi.fn(() => Promise.resolve(Response.json({ count: 0, results: [] })));
  vi.stubGlobal("fetch", send);
  return send;
}

it("searches for a signed-in user", async () => {
  const send = stubAdzuna();
  const { as } = await signedInAs(makeTest());
  expect(await as.action(api.jobSearch.run, { search })).toEqual({ total: 0, jobs: [] });
  expect(send).toHaveBeenCalledOnce();
});

it("stops before it uses up the service", async () => {
  const send = stubAdzuna();
  const { as } = await signedInAs(makeTest());
  for (let n = 0; n < 20; n++) await as.action(api.jobSearch.run, { search });
  await expect(as.action(api.jobSearch.run, { search })).rejects.toSatisfy(
    refusedWith("JOB_SEARCH_BUSY"),
  );
  expect(send).toHaveBeenCalledTimes(20);
});

it("says so when no key is set", async () => {
  vi.stubEnv("ADZUNA_APP_ID", "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const { as } = await signedInAs(makeTest());
  await expect(as.action(api.jobSearch.run, { search })).rejects.toSatisfy(
    refusedWith("JOB_SEARCH_FAILED"),
  );
});
