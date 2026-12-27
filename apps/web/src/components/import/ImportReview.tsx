"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import type { ImportProposal } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Annotated } from "@/components/Annotated";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Sheet } from "@/components/Sheet";
import { ContactText } from "@/components/profile/ContactText";
import { changeItem, keptEntries, startReview } from "@/lib/import/review";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";
import { useSave } from "@/lib/use-save";
import type { Profile } from "@/components/profile/ProfileEditor";
import { KeepBox } from "./KeepBox";
import { ProposedEntry } from "./ProposedEntry";

/** Lets the user check, correct and pick what was found before it reaches the profile. */
export function ImportReview({
  id,
  proposal,
  profile,
}: {
  id: Id<"cvImports">;
  proposal: ImportProposal;
  profile: Profile;
}) {
  const t = useTranslations("Import");
  const tKind = useTranslations("EntryKind");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const accept = useMutation(api.imports.accept);
  const discard = useMutation(api.imports.discard);
  const [items, setItems] = useState(() =>
    startReview(
      proposal,
      profile.entries.map(({ entry }) => entry),
    ),
  );
  const [keepContact, setKeepContact] = useState(profile.contact === null);
  // Once accepted, the import is gone and this whole panel with it.
  const { busy, error, save } = useSave(() => undefined);
  const entries = keptEntries(items);
  const contact = proposal.contact !== null && keepContact;

  return (
    <Annotated>
      <Sheet id="review" title={t("reviewTitle")}>
        <p className="mt-2 max-w-prose">{t("reviewIntro")}</p>

        {proposal.contact && (
          <div className="mt-6">
            <h3 className="border-b border-rule-soft pb-1 font-semibold text-ink-quiet">
              {tProfile("contact")}
            </h3>
            <div className="flex items-start gap-3">
              <KeepBox
                label={t("keep", { name: tProfile("contact") })}
                checked={keepContact}
                onChange={setKeepContact}
              />
              <div className="min-w-0">
                <ContactText contact={proposal.contact.details} />
                {profile.contact !== null && (
                  <p className="text-sm text-ink-quiet">{t("contactReplaces")}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {ENTRY_KINDS.map((kind) => {
          const ofKind = items.filter(({ draft }) => draft.details.kind === kind);
          if (ofKind.length === 0) return null;
          return (
            <div key={kind} className="mt-6">
              <h3 className="border-b border-rule-soft pb-1 font-semibold text-ink-quiet">
                {tKind(kind)}
              </h3>
              <ul>
                {ofKind.map((item) => (
                  <ProposedEntry
                    key={item.index}
                    item={item}
                    onChange={(change) => setItems((now) => changeItem(now, item.index, change))}
                  />
                ))}
              </ul>
            </div>
          );
        })}

        {proposal.leftOut.length > 0 && (
          <div className="mt-6 border-t border-rule-soft pt-4">
            <h3 className="font-semibold">{t("leftOutTitle")}</h3>
            <p className="mt-1 max-w-prose text-sm text-ink-quiet">{t("leftOutIntro")}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {proposal.leftOut.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        )}

        <ErrorMessage text={error && tProblem(error)} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            look="primary"
            disabled={busy || (entries.length === 0 && !contact)}
            onClick={() => save(() => accept({ id, contact, entries }))}
          >
            {t("accept", { count: entries.length + (contact ? 1 : 0) })}
          </Button>
          <Button disabled={busy} onClick={() => save(() => discard({ id }))}>
            {t("discard")}
          </Button>
        </div>
      </Sheet>
    </Annotated>
  );
}
