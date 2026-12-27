"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import type { CvLanguage } from "@cv/protocol";
import { useMutation, useQuery } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import { useSave } from "@/lib/use-save";
import { StrongerPanel } from "./StrongerPanel";

/** The button that makes one line stronger, or the interview about it once it has started. */
export function Stronger({
  entryId,
  statementId,
  cvId,
  text,
}: {
  entryId: string;
  statementId: string;
  /** The CV whose wording is changed. Null for the profile. */
  cvId: Id<"tailoredCvs"> | null;
  text: string;
}) {
  const t = useTranslations("Stronger");
  const tProblem = useTranslations("Problem");
  const language: CvLanguage = useLocale();
  const interview = useQuery(api.interviews.get, {});
  const start = useMutation(api.interviews.start);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [startedHere, setStartedHere] = useState(false);

  if (interview?.statementId === statementId && interview.cvId === cvId) {
    return <StrongerPanel interview={interview} text={text} takeFocus={startedHere} />;
  }
  return (
    <div>
      <TextButton
        aria-label={t("startNamed", { text })}
        disabled={busy || interview === undefined}
        onClick={() => {
          setStartedHere(true);
          void save(() => start({ entryId, statementId, cvId, language }));
        }}
      >
        {t("start")}
      </TextButton>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
