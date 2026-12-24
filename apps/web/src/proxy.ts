import {
  convexAuthNextjsMiddleware,
  nextjsMiddlewareRedirect,
} from "@convex-dev/auth/nextjs/server";
import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { relayAuthErrorCodes } from "./lib/auth-error-relay";
import { convexUrl } from "./lib/env";

const THIRTY_DAYS = 60 * 60 * 24 * 30;
const SIGNED_IN_PAGES = ["profile"];

globalThis.fetch = relayAuthErrorCodes(globalThis.fetch, convexUrl());

/** Adds the visitor's language to the address: `/` becomes `/en` or `/mk`. */
const withLanguage = createMiddleware(routing);

/**
 * Sends visitors to the right page. This is a convenience, not the protection:
 * every backend function checks the sign-in itself.
 */
export default convexAuthNextjsMiddleware(
  async (request, { convexAuth }) => {
    const [, locale, page] = request.nextUrl.pathname.split("/");
    if (hasLocale(routing.locales, locale) && page !== undefined) {
      if (SIGNED_IN_PAGES.includes(page) && !(await convexAuth.isAuthenticated())) {
        return nextjsMiddlewareRedirect(request, `/${locale}/sign-in`);
      }
      if (page === "sign-in" && (await convexAuth.isAuthenticated())) {
        return nextjsMiddlewareRedirect(request, `/${locale}/profile`);
      }
    }
    return withLanguage(request);
  },
  // Codes are typed in, never taken from a link, so nobody can be signed in by a URL.
  { convexUrl: convexUrl(), shouldHandleCode: false, cookieConfig: { maxAge: THIRTY_DAYS } },
);

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)", "/api/auth"] };
