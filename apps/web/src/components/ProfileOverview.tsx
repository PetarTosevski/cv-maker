"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";

export function ProfileOverview() {
  const t = useTranslations("Profile");
  const tApp = useTranslations("App");
  const me = useQuery(api.users.me, {});

  if (me === undefined) return <p role="status">{tApp("loading")}</p>;
  return (
    <>
      {me.email !== null && <p className="text-muted">{t("signedInAs", { email: me.email })}</p>}
      <p className="mt-8 max-w-prose">{t("empty")}</p>
    </>
  );
}
