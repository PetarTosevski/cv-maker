"use client";

import { api } from "@cv/backend/api";
import { MAX_STORY } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextArea } from "@/components/TextField";
import { useSave } from "@/lib/use-save";

/** For someone without a CV: they write freely and check what was made of it. */
export function StoryForm() {
  const t = useTranslations("Import");
  const tProblem = useTranslations("Problem");
  const tell = useMutation(api.imports.tell);
  // Once sent, the panel shows that it is being read and this form is gone.
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [empty, setEmpty] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("story");
    const story = typeof typed === "string" ? typed.trim() : "";
    setEmpty(story === "");
    if (story !== "") void save(() => tell({ requestId, story }));
  }

  return (
    <form onSubmit={submit} noValidate className="mt-5 border-t border-rule-soft pt-5">
      <h3 className="font-semibold">{t("tellTitle")}</h3>
      <TextArea
        label={t("tellLabel")}
        hint={t("tellHint")}
        problem={empty ? tProblem("REQUIRED") : undefined}
        name="story"
        rows={6}
        maxLength={MAX_STORY}
      />
      <ErrorMessage text={error && tProblem(error)} />
      <SubmitButton busy={busy}>{t("tell")}</SubmitButton>
    </form>
  );
}
