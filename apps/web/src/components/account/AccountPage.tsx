"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { Annotated } from "@/components/Annotated";
import { PrivacyLink } from "@/components/PrivacyLink";
import { LINK } from "@/components/TextButton";
import { Link } from "@/i18n/navigation";
import { DeleteAccount } from "./DeleteAccount";
import { ExportData } from "./ExportData";

export function AccountPage() {
  const t = useTranslations("Account");
  const tApp = useTranslations("App");
  const me = useQuery(api.users.me, {});
  if (me === undefined) return <p role="status">{tApp("loading")}</p>;
  return (
    <>
      {me.email !== null && (
        <p className="text-ink-quiet">{t("signedInAs", { email: me.email })}</p>
      )}
      {me.owner && (
        <p className="mt-2">
          <Link href="/usage" className={LINK}>
            {t("usage")}
          </Link>
        </p>
      )}
      <Annotated note={<PrivacyLink />}>
        <ExportData />
      </Annotated>
      <Annotated>
        <DeleteAccount email={me.email ?? ""} />
      </Annotated>
    </>
  );
}
