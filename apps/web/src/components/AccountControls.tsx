"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const STYLE = "inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline";

export function AccountControls() {
  const t = useTranslations("App");
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <Link href="/sign-in" className={STYLE}>
        {t("signIn")}
      </Link>
    );
  }
  return (
    <button type="button" className={STYLE} onClick={() => void signOut()}>
      {t("signOut")}
    </button>
  );
}
