"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { useSave } from "@/lib/use-save";

/** One round of questions. What stays empty is something the user doesn't know. */
export function AnswerForm({
  questions,
  followUp,
  cancel,
}: {
  questions: { id: string; question: string }[];
  followUp: boolean;
  cancel: ReactNode;
}) {
  const t = useTranslations("Stronger");
  const tProblem = useTranslations("Problem");
  const answer = useMutation(api.interviews.answer);
  const { busy, error, save } = useSave(() => undefined);
  const [empty, setEmpty] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const answers = questions.map(({ id }) => {
      const typed = form.get(id);
      return { id, answer: typeof typed === "string" ? typed : "" };
    });
    // Without a single answer there would be nothing to write.
    const none = !followUp && answers.every((item) => item.answer.trim() === "");
    setEmpty(none);
    if (none) event.currentTarget.querySelector("input")?.focus();
    else void save(() => answer({ answers }));
  }

  return (
    <form onSubmit={submit} noValidate>
      <p role="status" className="mt-1">
        {t(followUp ? "followUp" : "intro")}
      </p>
      {questions.map(({ id, question }, index) => (
        <TextField
          key={id}
          label={question}
          problem={empty && index === 0 ? t("needOne") : undefined}
          name={id}
          maxLength={300}
          autoComplete="off"
        />
      ))}
      <p className="mt-3 text-sm text-ink-quiet">{t("privacy")}</p>
      <ErrorMessage text={error && tProblem(error)} />
      <div className="flex flex-wrap gap-3">
        <SubmitButton busy={busy}>{t("continue")}</SubmitButton>
        {cancel}
      </div>
    </form>
  );
}
