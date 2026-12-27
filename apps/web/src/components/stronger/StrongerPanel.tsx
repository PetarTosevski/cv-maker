"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { useSave } from "@/lib/use-save";
import { AnswerForm } from "./AnswerForm";
import { SuggestionForm } from "./SuggestionForm";

type Interview = NonNullable<FunctionReturnType<typeof api.interviews.get>>;

/** The interview about one line, wherever it is. */
export function StrongerPanel({
  interview: { state, rounds },
  text,
  takeFocus,
}: {
  interview: Interview;
  text: string;
  /** After a click on the button this replaces, so the keyboard stays here. */
  takeFocus: boolean;
}) {
  const t = useTranslations("Stronger");
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (takeFocus) panel.current?.focus();
  }, [takeFocus]);

  return (
    <div
      ref={panel}
      role="group"
      aria-label={t("startNamed", { text })}
      tabIndex={-1}
      className="my-3 basis-full border-2 border-pencil bg-paper p-4"
    >
      <p className="font-serif text-xl font-semibold">{t("start")}</p>
      {state.kind === "working" && (
        <>
          <p role="status" className="mt-2">
            {t("working")}
          </p>
          <Cancel />
        </>
      )}
      {state.kind === "asking" && (
        <AnswerForm
          key={rounds}
          questions={state.questions}
          followUp={rounds > 0}
          cancel={<Cancel />}
        />
      )}
      {state.kind === "proposal" && <SuggestionForm text={state.text} added={state.added} />}
      {state.kind === "nothing" && <Nothing />}
      {state.kind === "failed" && <Failed outage={state.code === "AI_NOT_AVAILABLE"} />}
    </div>
  );
}

function Cancel() {
  const t = useTranslations("Stronger");
  const cancel = useMutation(api.interviews.cancel);
  return (
    <Button className="mt-5" onClick={() => void cancel({})}>
      {t("cancel")}
    </Button>
  );
}

function Nothing() {
  const t = useTranslations("Stronger");
  const tProblem = useTranslations("Problem");
  const settle = useMutation(api.interviews.settle);
  const { busy, error, save } = useSave(() => undefined);
  return (
    <>
      <p role="status" className="mt-2">
        {t("nothing")}
      </p>
      <Button
        className="mt-4"
        disabled={busy}
        onClick={() => void save(() => settle({ text: null }))}
      >
        {t("close")}
      </Button>
      <ErrorMessage text={error && tProblem(error)} />
    </>
  );
}

function Failed({ outage }: { outage: boolean }) {
  const t = useTranslations("Stronger");
  const tProblem = useTranslations("Problem");
  const retry = useMutation(api.interviews.retry);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  return (
    <div className="mt-3">
      <Message kind="problem" role="alert">
        <p>{outage ? tProblem("AI_NOT_AVAILABLE") : t("failed")}</p>
        <div className="flex flex-wrap gap-3">
          <Button className="mt-5" disabled={busy} onClick={() => void save(() => retry({}))}>
            {t("retry")}
          </Button>
          <Cancel />
        </div>
        <ErrorMessage text={error && tProblem(error)} />
      </Message>
    </div>
  );
}
