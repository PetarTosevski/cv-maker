"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSave } from "@/lib/use-save";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { Message } from "./Message";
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
    <div role="group" aria-label={t("deleteNamed", { name })} className="basis-full py-2">
      <Message kind="problem">
        <p>{t("confirmDelete", { name })}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button look="confirmDanger" autoFocus disabled={busy} onClick={() => save(onDelete)}>
            {t("delete")}
          </Button>
          <Button onClick={() => setAsking(false)}>{t("keepIt")}</Button>
        </div>
        <ErrorMessage text={error && tProblem(error)} />
      </Message>
    </div>
  );
}
