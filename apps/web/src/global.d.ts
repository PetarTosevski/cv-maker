import type { routing } from "@/i18n/routing";
import type messages from "../messages/en.json";

// A mistyped locale or message key is a type error instead of a blank string.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
