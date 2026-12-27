"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { FormActions } from "@/components/FormActions";
import { TextArea } from "@/components/TextField";
import { TextButton } from "@/components/TextButton";
import type { WordedPart } from "@/lib/cv/worded-parts";
import { useSave } from "@/lib/use-save";

/** One text of the CV next to the user's own words, with what they can do about it. */
export function WordedRow({
  cvId,
  part: { part, worded, own },
}: {
  cvId: Id<"tailoredCvs">;
  part: WordedPart;
}) {
  const t = useTranslations("Cv");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const reword = useMutation(api.cvs.reword);
  const [editing, setEditing] = useState(false);
  const [empty, setEmpty] = useState(false);
  const { busy, error, save } = useSave(() => setEditing(false), { reuse: true });
  const { text, status, added } = worded;
  const change = (to: Parameters<typeof reword>[0]["change"]) =>
    save(() => reword({ id: cvId, part, change: to }));

  function startEditing() {
    setEmpty(false);
    setEditing(true);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const typed = new FormData(form).get("text");
    const written = typeof typed === "string" ? typed.trim() : "";
    setEmpty(written === "");
    if (written !== "") void change({ kind: "own", text: written });
    else (form.elements.namedItem("text") as HTMLElement).focus();
  }

  if (editing) {
    return (
      <li className="border-b border-line pb-4">
        <form onSubmit={submit} noValidate className="max-w-prose">
          <TextArea
            label={part.kind === "summary" ? t("summary") : t("line")}
            hint={own === undefined ? undefined : t("yourWords", { text: own })}
            problem={empty ? tProblem("REQUIRED") : undefined}
            name="text"
            rows={3}
            defaultValue={text}
            autoFocus
            required
          />
          <FormActions busy={busy} error={error} onCancel={() => setEditing(false)} />
        </form>
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 border-b border-line py-2">
      <div className="min-w-0 max-w-prose flex-1 basis-72 py-2 break-words">
        <p>{text}</p>
        {status === "check" && added !== undefined && (
          <p className="text-danger">{t("mayAdd", { added })}</p>
        )}
        {own !== undefined && own !== text && (
          <p className="text-sm text-muted">{t("yourWords", { text: own })}</p>
        )}
        <ErrorMessage text={error && tProblem(error)} />
      </div>
      <div className="flex flex-wrap gap-x-5">
        {status === "check" && (
          <TextButton
            aria-label={t("confirmNamed", { text })}
            disabled={busy}
            onClick={() => change({ kind: "confirm" })}
          >
            {t("confirm")}
          </TextButton>
        )}
        {(own === undefined ? part.kind === "summary" : own !== text) && (
          <TextButton
            aria-label={t(own === undefined ? "removeNamed" : "originalNamed", { text })}
            disabled={busy}
            onClick={() => change({ kind: "original" })}
          >
            {own === undefined ? t("removeSummary") : t("original")}
          </TextButton>
        )}
        <TextButton aria-label={t("editNamed", { text })} onClick={startEditing}>
          {tProfile("edit")}
        </TextButton>
      </div>
    </li>
  );
}
