"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Each language is named in itself, so it can be found from the other one. */
const NAMES = { en: "English", mk: "Македонски" } as const;

export function LanguageSwitcher() {
  const t = useTranslations("App");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("language")} className="flex gap-4">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          lang={locale}
          aria-current={locale === current ? "true" : undefined}
          className="inline-flex min-h-11 items-center text-accent underline-offset-4 aria-[current]:font-semibold aria-[current]:underline"
        >
          {NAMES[locale]}
        </Link>
      ))}
    </nav>
  );
}
