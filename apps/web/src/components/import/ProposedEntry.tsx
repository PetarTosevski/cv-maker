"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { TextButton } from "@/components/TextButton";
import { EntryForm } from "@/components/profile/EntryForm";
import { EntryText } from "@/components/profile/EntryText";
import type { ReviewItem } from "@/lib/import/review";
import { describeEntry } from "@/lib/profile/describe-entry";
import { KeepBox } from "./KeepBox";

export function ProposedEntry({
  item: { draft, keep, already, levelWords },
  onChange,
}: {
  item: ReviewItem;
  onChange: (change: Partial<Pick<ReviewItem, "draft" | "keep">>) => void;
}) {
  const t = useTranslations("Import");
  const tProfile = useTranslations("Profile");
  const [editing, setEditing] = useState(false);
  const { name } = describeEntry(draft.details, {
    present: tProfile("present"),
    about: tProfile("about"),
  });
  const hasLevel = draft.details.kind === "language" && draft.details.level !== undefined;

  if (editing) {
    return (
      <li>
        <EntryForm
          kind={draft.details.kind}
          draft={draft}
          onSave={(changed) => {
            onChange({ draft: changed, keep: true });
            return Promise.resolve();
          }}
          onClose={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className="flex items-start gap-3">
      <KeepBox
        label={t("keep", { name })}
        checked={keep}
        onChange={(checked) => onChange({ keep: checked })}
      />
      <div className={`min-w-0 flex-1 ${keep ? "" : "text-ink-quiet line-through"}`}>
        <EntryText draft={draft} />
        {levelWords !== undefined && !hasLevel && (
          <p className="text-sm text-pencil">{t("pickLevel", { words: levelWords })}</p>
        )}
      </div>
      <div className="flex flex-col items-end">
        <TextButton aria-label={tProfile("editNamed", { name })} onClick={() => setEditing(true)}>
          {tProfile("edit")}
        </TextButton>
        {already && <span className="text-sm text-ink-quiet">{t("already")}</span>}
      </div>
    </li>
  );
}
