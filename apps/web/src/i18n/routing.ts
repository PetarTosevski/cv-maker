import { defineRouting } from "next-intl/routing";

/** The app's own languages. The language of a CV is a separate choice. */
export const routing = defineRouting({
  locales: ["en", "mk"],
  defaultLocale: "en",
  localePrefix: "always",
});
