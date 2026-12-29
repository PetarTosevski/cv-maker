import { isCvError } from "@cv/core";
import { expect, it, vi } from "vitest";
import { WebPostingSource } from "./web-posting-source.ts";

const html = (body: string, init: ResponseInit = {}) =>
  new Response(`<html><body><main>${body}</main></body></html>`, {
    headers: { "content-type": "text/html; charset=utf-8" },
    ...init,
  });
const to = (location: string) => new Response(null, { status: 302, headers: { location } });
const start = "https://jobs.example.com/roles/12";
const codeOf = (error: unknown) => (isCvError(error) ? error.code : "other");

it("opens the page once and returns its posting, sending nothing about the user", async () => {
  const send = vi.fn<typeof fetch>(() => Promise.resolve(html("<h1>Cook</h1><p>Lunch</p>")));
  expect(await new WebPostingSource(send).read(start)).toBe("Cook\nLunch");
  expect(send).toHaveBeenCalledOnce();
  const headers = send.mock.calls[0]?.[1]?.headers as Record<string, string>;
  expect(Object.keys(headers).sort()).toEqual(["accept", "accept-language", "user-agent"]);
});

it("follows a page that moved, also to a relative address", async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(to("/roles/12-cook"))
    .mockResolvedValueOnce(html("<p>Cook</p>"));
  expect(await new WebPostingSource(send).read(start)).toBe("Cook");
  expect(send.mock.calls[1]?.[0]).toBe("https://jobs.example.com/roles/12-cook");
});

it("does not follow a link to somewhere that isn't allowed", async () => {
  for (const [location, code] of [
    ["https://www.linkedin.com/authwall?sessionRedirect=x", "LINK_NOT_READABLE"],
    ["http://169.254.169.254/latest/meta-data", "LINK_INVALID"],
  ] as const) {
    const send = vi.fn<typeof fetch>(() => Promise.resolve(to(location)));
    await expect(new WebPostingSource(send).read(start)).rejects.toSatisfy(
      (error) => codeOf(error) === code,
    );
    expect(send).toHaveBeenCalledOnce();
  }
});

it("refuses a first address that isn't allowed, whoever asks", async () => {
  const send = vi.fn<typeof fetch>(() => Promise.resolve(html("<p>Cook</p>")));
  await expect(
    new WebPostingSource(send).read("https://www.linkedin.com/in/someone"),
  ).rejects.toSatisfy((error) => codeOf(error) === "LINK_NOT_ALLOWED");
  expect(send).not.toHaveBeenCalled();
});

it("opens a LinkedIn job without the part of the link that is about the user", async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(to("https://mk.linkedin.com/jobs/view/cook-at-bistro-1?trk=a"))
    .mockResolvedValueOnce(html("<p>Cook</p>"));
  const link = "https://www.linkedin.com/jobs/view/1/?trackingId=abc&refId=d";
  expect(await new WebPostingSource(send).read(link)).toBe("Cook");
  expect(send.mock.calls.map(([address]) => address)).toEqual([
    "https://www.linkedin.com/jobs/view/1",
    "https://mk.linkedin.com/jobs/view/cook-at-bistro-1",
  ]);
});

it("gives up on a page that keeps moving", async () => {
  const send = vi.fn<typeof fetch>(() => Promise.resolve(to("https://jobs.example.com/again")));
  await expect(new WebPostingSource(send).read(start)).rejects.toSatisfy(
    (error) => codeOf(error) === "LINK_NOT_READABLE",
  );
  expect(send).toHaveBeenCalledTimes(5);
});

it.each([
  ["a page that asks to sign in", () => Promise.resolve(html("Sign in", { status: 403 }))],
  [
    "a file that is no page",
    () =>
      Promise.resolve(new Response("%PDF-", { headers: { "content-type": "application/pdf" } })),
  ],
  ["a site that doesn't answer", () => Promise.reject(new TypeError("fetch failed"))],
])("can't read %s", async (_, answer) => {
  await expect(new WebPostingSource(vi.fn<typeof fetch>(answer)).read(start)).rejects.toSatisfy(
    (error) => codeOf(error) === "LINK_NOT_READABLE",
  );
});
