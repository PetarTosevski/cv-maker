"use client";

import { api } from "@cv/backend/api";
import type { ProfileQuestion } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { useSave } from "@/lib/use-save";

/** One question. Answered or skipped, it disappears from the live list. */
export function QuestionForm({
  question: { id, question },
  line,
}: {
  question: ProfileQuestion;
  line: string;
}) {
  const t = useTranslations("Questions");
  const tProblem = useTranslations("Problem");
  const answer = useMutation(api.questions.answer);
  const skip = useMutation(api.questions.skip);
  const { busy, error, save } = useSave(() => undefined);
  const [empty, setEmpty] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("answer");
    const text = typeof typed === "string" ? typed.trim() : "";
    setEmpty(text === "");
    if (text !== "") void save(() => answer({ questionId: id, answer: text }));
  }

  return (
    <li className="border-b border-rule-soft pb-5">
      <form onSubmit={submit} noValidate>
        <TextField
          label={question}
          hint={t("about", { line })}
          problem={empty ? tProblem("REQUIRED") : undefined}
          name="answer"
          maxLength={300}
          autoComplete="off"
        />
        <ErrorMessage text={error && tProblem(error)} />
        <div className="flex gap-3">
          <SubmitButton busy={busy}>{busy ? t("saving") : t("save")}</SubmitButton>
          <Button
            className="mt-5"
            aria-label={t("skipNamed", { question })}
            disabled={busy}
            onClick={() => save(() => skip({ questionId: id }))}
          >
            {t("skip")}
          </Button>
        </div>
      </form>
    </li>
  );
}
