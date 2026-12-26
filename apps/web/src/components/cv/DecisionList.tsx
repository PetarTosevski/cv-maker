"use client";

import type { Id } from "@cv/backend/data-model";
import type { CvPlan, ProfileSnapshot, TargetBrief } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";
import { Block } from "./Block";
import { DecisionItem } from "./DecisionItem";

/** Every entry of the profile, what happened to it in this CV, and why. */
export function DecisionList({
  cvId,
  snapshot,
  brief,
  plan,
}: {
  cvId: Id<"tailoredCvs">;
  snapshot: ProfileSnapshot;
  brief: TargetBrief;
  plan: CvPlan;
}) {
  const t = useTranslations("Cv");
  const tKind = useTranslations("EntryKind");
  const entries = new Map(snapshot.entries.map(({ id, entry }) => [id, entry]));
  return (
    <Block title={t("whyTitle")} intro={t("whyIntro")}>
      {ENTRY_KINDS.map((kind) => {
        const items = plan.items.filter(
          ({ entryId }) => entries.get(entryId)?.details.kind === kind,
        );
        if (items.length === 0) return null;
        return (
          <div key={kind} className="mt-6">
            <h3 className="font-semibold text-muted">{tKind(kind)}</h3>
            <ul>
              {items.map((item) => (
                <DecisionItem
                  key={item.entryId}
                  cvId={cvId}
                  item={item}
                  entries={entries}
                  brief={brief}
                />
              ))}
            </ul>
          </div>
        );
      })}
    </Block>
  );
}
