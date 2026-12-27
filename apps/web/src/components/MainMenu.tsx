"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { usePopup } from "@/lib/use-popup";
import { Icon } from "./Icon";

const PAGES = ["profile", "find", "jobs", "account"] as const;

/** The CV of a job belongs to the jobs. */
function usePages() {
  const pathname = usePathname();
  return PAGES.map((page) => ({
    page,
    current: pathname === `/${page}` || pathname.startsWith(`/${page}/`),
  }));
}

/** The pages of a signed-in user, in a row. */
export function MainMenu() {
  const t = useTranslations("App");
  const { isAuthenticated } = useConvexAuth();
  const pages = usePages();
  if (!isAuthenticated) return null;
  return (
    <nav aria-label={t("menu")} className="flex gap-6 max-md:hidden">
      {pages.map(({ page, current }) => (
        <Link
          key={page}
          href={`/${page}`}
          aria-current={current ? "page" : undefined}
          className="inline-flex min-h-11 items-center border-y-3 border-transparent hover:text-pencil aria-[current]:border-b-pencil aria-[current]:font-semibold aria-[current]:text-pencil"
        >
          {t(page)}
        </Link>
      ))}
    </nav>
  );
}

/** The same pages behind a button, for small screens. */
export function PhoneMenu() {
  const t = useTranslations("App");
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const pages = usePages();
  const id = useId();
  const { open, setOpen, box } = usePopup<HTMLDivElement>();
  if (!isAuthenticated) return null;
  const row = "flex min-h-13 w-full items-center border-t border-rule-soft px-4";
  return (
    <div ref={box} className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded border border-field bg-paper px-2.5 font-semibold"
      >
        <Icon name={open ? "close" : "menu"} />
        {t(open ? "closeMenu" : "openMenu")}
      </button>
      <nav
        id={id}
        aria-label={t("menu")}
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 border-b border-rule bg-paper shadow-sheet"
      >
        {pages.map(({ page, current }) => (
          <Link
            key={page}
            href={`/${page}`}
            aria-current={current ? "page" : undefined}
            onClick={() => setOpen(false)}
            className={`${row} aria-[current]:border-l-4 aria-[current]:border-l-pencil aria-[current]:font-semibold aria-[current]:text-pencil`}
          >
            {t(page)}
          </Link>
        ))}
        <button type="button" className={row} onClick={() => void signOut()}>
          {t("signOut")}
        </button>
      </nav>
    </div>
  );
}
