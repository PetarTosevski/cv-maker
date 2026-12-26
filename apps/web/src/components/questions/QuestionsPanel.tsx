"use client";

import { api } from "@cv/backend/api";
import type { Entry } from "@cv/protocol";
import { useMutation, useQuery } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";
import { QuestionForm } from "./QuestionForm";

/** Offers questions about lines that could say more, and collects the answers. */
export function QuestionsPanel({ entries }: { entries: { entry: Entry }[] }) {
  const t = useTranslations("Questions");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const current = useQuery(api.questions.get, {});
  const start = useMutation(api.questions.start);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });

  if (current === undefined) return null;
  const { state, questions, canAsk } = current;
  // Nothing was ever asked and there is nothing to ask about: no need for a panel.
  if (state === null && !canAsk) return null;
  const lines = new Map(
    entries.flatMap(({ entry }) => entry.statements.map(({ id, text }) => [id, text])),
  );

  return (
    <section aria-labelledby="questions" className="mt-10 border-t border-line pt-4">
      <h2 id="questions" className="text-xl font-semibold">
        {t("title")}
      </h2>
      <p className="mt-2 max-w-prose">{t("intro")}</p>
      {state?.kind === "failed" && (
        <p role="alert" className="mt-2 text-danger">
          {t("failed")}
        </p>
      )}
      {questions.length > 0 && (
        <ul className="mt-4 max-w-xl">
          {questions.map((question) => (
            <QuestionForm
              key={question.id}
              question={question}
              line={lines.get(question.statementId) ?? ""}
            />
          ))}
        </ul>
      )}
      {state?.kind === "working" ? (
        <p role="status" className="mt-3">
          {t("working")}
        </p>
      ) : questions.length > 0 ? null : canAsk ? (
        <>
          <p className="mt-2 max-w-prose text-sm text-muted">{t("privacy")}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => save(() => start({ language: locale }))}
            className="mt-3 min-h-11 rounded border border-accent px-5 font-medium text-accent disabled:opacity-70"
          >
            {t(state?.kind === "ready" ? "more" : "start")}
          </button>
        </>
      ) : (
        <p className="mt-2 text-muted">{t("done")}</p>
      )}
      <ErrorMessage text={error && tProblem(error)} />
    </section>
  );
}
