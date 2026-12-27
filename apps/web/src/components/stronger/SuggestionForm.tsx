"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { SubmitButton } from "@/components/SubmitButton";
import { TextArea } from "@/components/TextField";
import { useSave } from "@/lib/use-save";

/** The new line, to take as it is, change or refuse. The old one stands right above. */
export function SuggestionForm({ text, added }: { text: string; added: string | undefined }) {
  const t = useTranslations("Stronger");
  const tCv = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const settle = useMutation(api.interviews.settle);
  const { busy, error, save } = useSave(() => undefined);
  const [empty, setEmpty] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("line");
    const line = typeof typed === "string" ? typed.trim() : "";
    setEmpty(line === "");
    if (line !== "") void save(() => settle({ text: line }));
  }

  return (
    <form onSubmit={submit} noValidate>
      <p role="status" className="mt-1">
        {t("suggestion")}
      </p>
      {added !== undefined && (
        <div className="mt-3">
          <Message kind="check">
            <p className="font-semibold">{tCv("checkWords", { added })}</p>
            <p>{t("checkFirst")}</p>
          </Message>
        </div>
      )}
      <TextArea
        label={t("newLine")}
        problem={empty ? tProblem("REQUIRED") : undefined}
        name="line"
        rows={4}
        defaultValue={text}
        maxLength={1000}
      />
      <p className="mt-2 text-sm text-ink-quiet">{t("answersStay")}</p>
      <ErrorMessage text={error && tProblem(error)} />
      <div className="flex flex-wrap gap-3">
        <SubmitButton busy={busy}>{t("use")}</SubmitButton>
        <Button
          className="mt-5"
          disabled={busy}
          onClick={() => void save(() => settle({ text: null }))}
        >
          {t("keep")}
        </Button>
      </div>
    </form>
  );
}
