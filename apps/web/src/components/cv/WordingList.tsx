"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import type { WordedPart } from "@/lib/cv/worded-parts";
import { Block } from "./Block";
import { WordedRow } from "./WordedRow";

/** Every text of the CV, to change by hand. Doubtful ones are in the list above. */
export function WordingList({ cvId, parts }: { cvId: Id<"tailoredCvs">; parts: WordedPart[] }) {
  const t = useTranslations("Cv");
  return (
    <Block title={t("wordingTitle")} intro={t("wordingIntro")}>
      <ul className="mt-3">
        {parts
          .filter(({ worded }) => worded.status !== "check")
          .map((part) => (
            <WordedRow key={part.key} cvId={cvId} part={part} />
          ))}
      </ul>
    </Block>
  );
}
