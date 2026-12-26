"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { ImportPanel } from "@/components/import/ImportPanel";
import { QuestionsPanel } from "@/components/questions/QuestionsPanel";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";
import { ContactSection } from "./ContactSection";
import { EntrySection } from "./EntrySection";

export function ProfileEditor() {
  const t = useTranslations("Profile");
  const tApp = useTranslations("App");
  const me = useQuery(api.users.me, {});
  const profile = useQuery(api.profile.get, {});

  if (me === undefined || profile === undefined) return <p role="status">{tApp("loading")}</p>;
  return (
    <>
      {me.email !== null && (
        <p className="text-sm text-muted">{t("signedInAs", { email: me.email })}</p>
      )}
      <p className="mt-4 max-w-prose">{t("intro")}</p>
      <ImportPanel profile={profile} />
      <QuestionsPanel entries={profile.entries} />
      <ContactSection contact={profile.contact} accountEmail={me.email} />
      {ENTRY_KINDS.map((kind) => (
        <EntrySection
          key={kind}
          kind={kind}
          entries={profile.entries.filter(({ entry }) => entry.details.kind === kind)}
        />
      ))}
    </>
  );
}
