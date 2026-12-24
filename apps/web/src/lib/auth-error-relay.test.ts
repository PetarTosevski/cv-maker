import { expect, it, vi } from "vitest";
import { relayAuthErrorCodes } from "./auth-error-relay";
import { signInErrorKey } from "./sign-in-error";

const URL = "https://happy-otter-123.convex.cloud";
const production = (errorData: unknown) => ({
  status: "error",
  errorMessage: "[Request ID: 1] Server Error",
  errorData,
});

async function relayed(body: unknown, path = "/api/action"): Promise<{ errorMessage: string }> {
  const inner = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status: 560 })));
  const response = await relayAuthErrorCodes(inner, URL)(`${URL}${path}`);
  expect(response.status).toBe(560);
  return (await response.json()) as { errorMessage: string };
}

it("puts a known code where the browser can read it", async () => {
  const body = await relayed(production({ code: "CODE_RATE_LIMITED", email: "ana@example.com" }));
  expect(signInErrorKey(new Error(body.errorMessage), "CODE_WRONG")).toBe("CODE_RATE_LIMITED");
  expect(body.errorMessage).not.toContain("ana@example.com");
});

it("leaves unknown errors and other requests alone", async () => {
  expect((await relayed(production({ code: "SOMETHING" }))).errorMessage).toContain("Server Error");
  const query = await relayed(production({ code: "CODE_WRONG" }), "/api/query");
  expect(query.errorMessage).toContain("Server Error");
});
