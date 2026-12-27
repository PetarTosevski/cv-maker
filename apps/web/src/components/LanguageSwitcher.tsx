"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { usePopup } from "@/lib/use-popup";
import { Icon } from "./Icon";

/** Each language is named in itself, so it can be found from the other one. */
const NAMES = { en: "English", mk: "Македонски" } as const;

export function LanguageSwitcher() {
  const t = useTranslations("App");
  const current = useLocale();
  const pathname = usePathname();
  const id = useId();
  const { open, setOpen, box } = usePopup<HTMLDivElement>();

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("languageNow", { name: NAMES[current] })}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded border border-field bg-paper px-2.5"
      >
        <Icon name="globe" />
        {NAMES[current]}
        <Icon name="down" className="size-4 max-sm:hidden" />
      </button>
      <nav
        id={id}
        aria-label={t("language")}
        hidden={!open}
        className="absolute right-0 z-20 mt-2 w-48 rounded border border-field bg-paper shadow-sheet"
      >
        {routing.locales.map((locale) => (
          <Link
            key={locale}
            href={pathname}
            locale={locale}
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center justify-between px-3 hover:bg-pencil-tint aria-[current]:bg-pencil-tint aria-[current]:font-semibold"
          >
            {NAMES[locale]}
            {locale === current && <Icon name="full" className="text-pencil" />}
          </Link>
        ))}
      </nav>
    </div>
  );
}
