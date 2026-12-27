"use client";

import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { FormActions } from "@/components/FormActions";
import { TextArea } from "@/components/TextField";
import type { useReword } from "@/lib/cv/use-reword";
import type { WordedPart } from "@cv/core";

/** Writes one text of the CV another way. The profile stays as it is. */
export function WordingForm({
  part: { part, worded, own },
  reword: { busy, error, change },
  onClose,
}: {
  part: WordedPart;
  reword: ReturnType<typeof useReword>;
  onClose: () => void;
}) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const [empty, setEmpty] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const typed = new FormData(form).get("text");
    const written = typeof typed === "string" ? typed.trim() : "";
    setEmpty(written === "");
    if (written !== "") change({ kind: "own", text: written });
    else (form.elements.namedItem("text") as HTMLElement).focus();
  }

  return (
    <form onSubmit={submit} noValidate className="pb-4">
      <TextArea
        label={part.kind === "summary" ? t("summary") : t("line")}
        hint={own === undefined ? t("onlyThisCv") : t("yourWords", { text: own })}
        problem={empty ? tProblem("REQUIRED") : undefined}
        name="text"
        rows={4}
        defaultValue={worded.text}
        autoFocus
        required
      />
      <FormActions busy={busy} error={error} onCancel={onClose} />
    </form>
  );
}
