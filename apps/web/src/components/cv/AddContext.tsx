"use client";

import type { Id } from "@cv/backend/data-model";
import { contextPart } from "@cv/core";
import type { Entry } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TextButton } from "@/components/TextButton";
import { useReword } from "@/lib/cv/use-reword";
import { WordingForm } from "./WordingForm";

/**
 * Says that this CV has no line about the employer, client or project of an
 * entry, whether none was written, it was refused or the user took it out, and
 * lets the user write one.
 */
export function AddContext({
  cvId,
  row,
  name,
  entry,
}: {
  cvId: Id<"tailoredCvs">;
  row: string;
  name: string;
  entry: Entry;
}) {
  const t = useTranslations("Cv");
  const [writing, setWriting] = useState(false);
  const part = contextPart(row, entry);
  const reword = useReword(cvId, part, () => setWriting(false));
  if (writing) {
    return (
      <li>
        <WordingForm part={part} reword={reword} onClose={() => setWriting(false)} />
      </li>
    );
  }
  return (
    <li className="py-2">
      <p className="text-sm text-ink-quiet">
        {t(`noContext.${entry.details.kind === "project" ? "project" : "job"}`)}
      </p>
      <TextButton aria-label={t("addContextNamed", { name })} onClick={() => setWriting(true)}>
        {t("addContext")}
      </TextButton>
    </li>
  );
}
