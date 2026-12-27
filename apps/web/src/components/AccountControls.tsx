"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LINK } from "./TextButton";

/** On small screens signing out is in the menu. */
export function AccountControls() {
  const t = useTranslations("App");
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <Link href="/sign-in" className={LINK}>
        {t("signIn")}
      </Link>
    );
  }
  return (
    <button type="button" className={`${LINK} max-md:hidden`} onClick={() => void signOut()}>
      {t("signOut")}
    </button>
  );
}
