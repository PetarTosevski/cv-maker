"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import type { WordedPart } from "@/lib/cv/worded-parts";
import { Block } from "./Block";
import { WordedRow } from "./WordedRow";

/** The lines that may claim more than the profile says. Shown first, until they are settled. */
export function CheckList({ cvId, parts }: { cvId: Id<"tailoredCvs">; parts: WordedPart[] }) {
  const t = useTranslations("Cv");
  if (parts.length === 0) return null;
  return (
    <Block title={t("checkTitle")} intro={t("checkIntro")}>
      <ul className="mt-3">
        {parts.map((part) => (
          <WordedRow key={part.key} cvId={cvId} part={part} />
        ))}
      </ul>
    </Block>
  );
}
