"use client";

import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const PAGES = ["profile", "find", "jobs", "account"] as const;

/** The pages of a signed-in user. */
export function MainMenu() {
  const t = useTranslations("App");
  const { isAuthenticated } = useConvexAuth();
  const pathname = usePathname();
  if (!isAuthenticated) return null;
  return (
    <nav aria-label={t("menu")} className="flex gap-5">
      {PAGES.map((page) => (
        <Link
          key={page}
          href={`/${page}`}
          aria-current={pathname === `/${page}` ? "page" : undefined}
          className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline aria-[current]:font-semibold aria-[current]:underline"
        >
          {t(page)}
        </Link>
      ))}
    </nav>
  );
}
