"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { Annotated } from "@/components/Annotated";
import { ImportPanel } from "@/components/import/ImportPanel";
import { ImportReview } from "@/components/import/ImportReview";
import { QuestionsPanel } from "@/components/questions/QuestionsPanel";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";
import { ContactSection } from "./ContactSection";
import { EntrySection } from "./EntrySection";
import { OnThisPage } from "./OnThisPage";

export type Profile = FunctionReturnType<typeof api.profile.get>;

/**
 * With an empty profile the ways to fill it come first. Afterwards the profile
 * itself does, unless an import needs a look.
 */
export function ProfileEditor() {
  const t = useTranslations("Profile");
  const tApp = useTranslations("App");
  const me = useQuery(api.users.me, {});
  const profile = useQuery(api.profile.get, {});
  const current = useQuery(api.imports.current, {});

  if (me === undefined || profile === undefined || current === undefined) {
    return <p role="status">{tApp("loading")}</p>;
  }
  if (current?.state.kind === "ready") {
    return (
      <ImportReview
        key={current.id}
        id={current.id}
        proposal={current.state.proposal}
        profile={profile}
      />
    );
  }

  const filled = profile.entries.length > 0;
  const importPanel = <ImportPanel key="import" current={current} filled={filled} />;
  const importFirst = !filled || current !== null;
  return (
    <>
      {me.email !== null && (
        <p className="text-sm text-ink-quiet">{t("signedInAs", { email: me.email })}</p>
      )}
      <p className="mt-2 max-w-prose text-lg">{t(filled ? "intro" : "introEmpty")}</p>
      {importFirst && importPanel}
      <Annotated note={filled && <OnThisPage entries={profile.entries} />}>
        <div className="space-y-6">
          <ContactSection contact={profile.contact} accountEmail={me.email} />
          {ENTRY_KINDS.map((kind) => (
            <EntrySection
              key={kind}
              kind={kind}
              entries={profile.entries.filter(({ entry }) => entry.details.kind === kind)}
            />
          ))}
        </div>
      </Annotated>
      <QuestionsPanel entries={profile.entries} />
      {!importFirst && importPanel}
    </>
  );
}
