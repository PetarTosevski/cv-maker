"use client";

import { api } from "@cv/backend/api";
import type { CvDocument } from "@cv/core";
import type { Id } from "@cv/backend/data-model";
import { useMutation, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { useSave } from "@/lib/use-save";
import { LetterEditor } from "./LetterEditor";
import { Panel } from "./Panel";

/** The cover letter that goes with this CV: asked for, being written, or ready to change. */
export function LetterSection({ cvId, sender }: { cvId: Id<"tailoredCvs">; sender: CvDocument }) {
  const t = useTranslations("Letter");
  const tProblem = useTranslations("Problem");
  const letter = useQuery(api.letters.get, { cvId });
  const write = useMutation(api.letters.write);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  if (letter === undefined) return null;
  const again = (label: string) => (
    <Button className="mt-3" disabled={busy} onClick={() => save(() => write({ cvId }))}>
      {label}
    </Button>
  );

  return (
    <div className="mt-10 max-w-[37.5rem] border-t border-rule-soft pt-6 max-lg:pb-20">
      <Panel title={t("title")}>
        {letter === null && (
          <div className="mt-3">
            <p>{t("none")}</p>
            <p className="mt-2 text-sm text-ink-quiet">{t("privacy")}</p>
            {again(t("write"))}
          </div>
        )}
        {letter?.state.kind === "working" && (
          <div className="mt-3">
            <Message kind="working" role="status">
              {t("working")}
            </Message>
          </div>
        )}
        {letter?.state.kind === "failed" && (
          <div className="mt-3">
            <Message kind="problem" role="alert">
              <p>{t(letter.state.code === "AI_NOT_AVAILABLE" ? "unavailable" : "failed")}</p>
              {again(t("retry"))}
            </Message>
          </div>
        )}
        {letter?.state.kind === "ready" && (
          <LetterEditor
            // What was saved or written again starts a fresh editor.
            key={letter.state.letter.text}
            cvId={cvId}
            letter={letter.state.letter}
            sender={sender}
            job={letter.job}
            language={letter.language}
            onWriteAgain={() => save(() => write({ cvId }))}
            writing={busy}
          />
        )}
        <ErrorMessage text={error && tProblem(error)} />
      </Panel>
    </div>
  );
}
