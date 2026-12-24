import { convexAuthNextjsMiddleware } from "@convex-dev/auth/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { relayAuthErrorCodes } from "./lib/auth-error-relay";
import { convexUrl } from "./lib/env";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

globalThis.fetch = relayAuthErrorCodes(globalThis.fetch, convexUrl());

/** Adds the visitor's language to the address: `/` becomes `/en` or `/mk`. */
const withLanguage = createMiddleware(routing);

/**
 * Keeps the sign-in in secure cookies and adds the language. Moving people to
 * and from the sign-in page is left to the pages: when both did it, the two
 * could collide and leave the wrong address over the right page.
 */
export default convexAuthNextjsMiddleware((request) => withLanguage(request), {
  convexUrl: convexUrl(),
  // Codes are typed in, never taken from a link, so nobody can be signed in by a URL.
  shouldHandleCode: false,
  cookieConfig: { maxAge: THIRTY_DAYS },
});

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)", "/api/auth"] };
