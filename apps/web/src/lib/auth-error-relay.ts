import { isCvErrorCode } from "@cv/core";

/**
 * Keeps the error code of a failed sign-in alive on its way to the browser.
 *
 * Convex Auth's Next.js proxy passes on only `error.message`, and a production
 * deployment blanks that message, so "too many codes" would arrive as "Server
 * Error". The code survives in `errorData`; this copies it into the message.
 * Only a known code is copied, never any other part of the error.
 */
function messageWithCode(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("errorData" in body)) return null;
  const data = body.errorData;
  if (typeof data !== "object" || data === null || !("code" in data)) return null;
  const { code } = data;
  return typeof code === "string" && isCvErrorCode(code) ? JSON.stringify({ code }) : null;
}

export function relayAuthErrorCodes(inner: typeof fetch, convexUrl: string): typeof fetch {
  return async (input, init) => {
    const response = await inner(input, init);
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith(convexUrl) || !url.endsWith("/api/action")) return response;
    const body: unknown = await response
      .clone()
      .json()
      .catch(() => null);
    const message = messageWithCode(body);
    if (message === null) return response;
    return Response.json(
      { ...(body as object), errorMessage: message },
      { status: response.status, statusText: response.statusText },
    );
  };
}
