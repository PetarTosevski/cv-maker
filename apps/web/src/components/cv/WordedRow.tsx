"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Stronger } from "@/components/stronger/Stronger";
import { TextButton } from "@/components/TextButton";
import { useReword } from "@/lib/cv/use-reword";
import type { WordedPart } from "@cv/core";
import { WordingForm } from "./WordingForm";

/** One text of the CV next to the user's own words, to change or put back. */
export function WordedRow({
  cvId,
  row,
  part,
  open,
}: {
  cvId: Id<"tailoredCvs">;
  /** The entry the text belongs to. */
  row: string;
  part: WordedPart;
  /** Whether to start with the form. */
  open: boolean;
}) {
  const t = useTranslations("Cv");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const [editing, setEditing] = useState(open);
  const reword = useReword(cvId, part, () => setEditing(false));
  const { busy, error, change } = reword;
  const { own } = part;
  const { text, status, added } = part.worded;

  const stronger = part.part.kind === "statement" && (
    <Stronger entryId={row} statementId={part.part.id} cvId={cvId} text={text} />
  );

  if (editing) {
    return (
      <li>
        <WordingForm key={text} part={part} reword={reword} onClose={() => setEditing(false)} />
        {stronger}
      </li>
    );
  }
  return (
    <li className="py-2 break-words">
      <p>{text}</p>
      {status === "check" && (
        <p className="text-sm text-check">
          {added === undefined ? t("checkTitle") : t("mayAdd", { added })}
        </p>
      )}
      {own !== undefined && own !== text && (
        <p className="text-sm text-ink-quiet">{t("yourWords", { text: own })}</p>
      )}
      <ErrorMessage text={error && tProblem(error)} />
      <div className="flex flex-wrap gap-x-5">
        <TextButton aria-label={t("editNamed", { text })} onClick={() => setEditing(true)}>
          {tProfile("edit")}
        </TextButton>
        {(own === undefined ? part.part.kind === "summary" : own !== text) && (
          <TextButton
            aria-label={t(own === undefined ? "removeNamed" : "originalNamed", { text })}
            disabled={busy}
            onClick={() => change({ kind: "original" })}
          >
            {own === undefined ? t("removeSummary") : t("original")}
          </TextButton>
        )}
      </div>
      {stronger}
    </li>
  );
}
