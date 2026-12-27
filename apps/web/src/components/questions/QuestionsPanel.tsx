"use client";

import { api } from "@cv/backend/api";
import type { Entry } from "@cv/protocol";
import { useMutation, useQuery } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { Annotated, Note } from "@/components/Annotated";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { Sheet } from "@/components/Sheet";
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
    <Annotated note={<Note>{t("privacy")}</Note>}>
      <Sheet id="questions" title={t("title")}>
        <p className="mt-2 max-w-prose">{t("intro")}</p>
        <ErrorMessage text={state?.kind === "failed" ? t("failed") : null} />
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
          <div className="mt-3">
            <Message kind="working" role="status">
              {t("working")}
            </Message>
          </div>
        ) : questions.length > 0 ? null : canAsk ? (
          <Button
            disabled={busy}
            onClick={() => save(() => start({ language: locale }))}
            className="mt-3"
          >
            {t(state?.kind === "ready" ? "more" : "start")}
          </Button>
        ) : (
          <p className="mt-2 text-ink-quiet">{t("done")}</p>
        )}
        <ErrorMessage text={error && tProblem(error)} />
      </Sheet>
    </Annotated>
  );
}
