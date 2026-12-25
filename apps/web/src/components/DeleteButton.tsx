"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSave } from "@/lib/use-save";
import { ErrorMessage } from "./ErrorMessage";
import { TextButton } from "./TextButton";

/** Asks once before deleting, in place. */
export function DeleteButton({
  name,
  onDelete,
}: {
  name: string;
  onDelete: () => Promise<unknown>;
}) {
  const t = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const [asking, setAsking] = useState(false);
  // On success the item, and this button with it, disappears from the live list.
  const { busy, error, save } = useSave(() => undefined);

  if (!asking) {
    return (
      <TextButton aria-label={t("deleteNamed", { name })} onClick={() => setAsking(true)}>
        {t("delete")}
      </TextButton>
    );
  }
  return (
    <div role="group" aria-label={t("deleteNamed", { name })} className="flex flex-wrap gap-x-5">
      <span className="inline-flex min-h-11 items-center">{t("confirmDelete")}</span>
      <TextButton autoFocus disabled={busy} onClick={() => save(onDelete)}>
        {t("delete")}
      </TextButton>
      <TextButton onClick={() => setAsking(false)}>{t("cancel")}</TextButton>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
