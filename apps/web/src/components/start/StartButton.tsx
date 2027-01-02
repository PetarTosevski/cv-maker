"use client";

import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/components/Button";
import { Link } from "@/i18n/navigation";

/** The way in: to the sign-in page, or for someone signed in, to where signing in leads. */
export function StartButton() {
  const t = useTranslations("Home");
  const { isLoading, isAuthenticated } = useConvexAuth();
  return (
    // Keeps its room until it is known which of the two to show.
    <div
      className={`mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 ${isLoading ? "invisible" : ""}`}
    >
      <Link href={isAuthenticated ? "/profile" : "/sign-in"} className={buttonClass("primary")}>
        {t(isAuthenticated ? "continue" : "start")}
      </Link>
      {!isAuthenticated && <span className="text-sm text-ink-quiet">{t("noPassword")}</span>}
    </div>
  );
}
