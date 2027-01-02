import { afterEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs } from "./setup";

const search = { what: "cook", place: { country: "GB" as const }, page: 1 };
const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;

afterEach(() => {
  vi.restoreAllMocks();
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
  expect(await as.action(api.jobSearch.run, { search })).toEqual({
    total: 0,
    more: false,
    jobs: [],
  });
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

it("says so when no service covers the country", async () => {
  vi.stubEnv("ADZUNA_APP_ID", "");
  const { as } = await signedInAs(makeTest());
  await expect(as.action(api.jobSearch.run, { search })).rejects.toSatisfy(
    refusedWith("JOB_SEARCH_NOT_COVERED"),
  );
});

/** Answers for each service by the address it is asked at. */
function stubServices(answers: Record<string, () => Response>) {
  const send = vi.fn((address: string) => {
    const host = new URL(address).host;
    return Promise.resolve(answers[host]?.() ?? new Response(null, { status: 500 }));
  });
  vi.stubGlobal("fetch", send);
  return send;
}
const greece = { ...search, place: { country: "GR" as const } };
const ad = { title: "Cook", link: "https://gr.jooble.org/jdp/1" };

it("uses the key for the country, and only there", async () => {
  vi.stubEnv("JOOBLE_KEYS", "RS:serbian, GR:greek");
  const send = stubServices({
    "gr.jooble.org": () => Response.json({ totalCount: 1, jobs: [ad] }),
  });
  const { as } = await signedInAs(makeTest());
  const { jobs } = await as.action(api.jobSearch.run, { search: greece });
  expect(jobs).toMatchObject([{ title: "Cook", source: "jooble" }]);
  expect(send.mock.calls[0]?.[0]).toBe("https://gr.jooble.org/api/greek");
});

it("shows what one service found when another fails, and logs no key", async () => {
  vi.stubEnv("ADZUNA_APP_ID", "id");
  vi.stubEnv("ADZUNA_APP_KEY", "secret");
  vi.stubEnv("JOOBLE_KEYS", "GB:british");
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  stubServices({ "uk.jooble.org": () => Response.json({ totalCount: 1, jobs: [ad] }) });
  const { as } = await signedInAs(makeTest());
  expect(await as.action(api.jobSearch.run, { search })).toMatchObject({ total: 1 });
  expect(log.mock.calls.join()).toContain("adzuna JOB_SEARCH_FAILED");
  expect(log.mock.calls.join()).not.toMatch(/secret|british/);
});
