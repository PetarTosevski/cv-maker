"use client";

import { api } from "@cv/backend/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Sheet } from "@/components/Sheet";
import { TextField } from "@/components/TextField";
import { useSave } from "@/lib/use-save";

/** Deletes everything, after the user has typed their address so it can't happen by accident. */
export function DeleteAccount({ email }: { email: string }) {
  const t = useTranslations("Account");
  const tProblem = useTranslations("Problem");
  const remove = useMutation(api.account.remove);
  const { signOut } = useAuthActions();
  const { busy, error, save } = useSave(() => undefined);
  const [asking, setAsking] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("email");
    void save(async () => {
      await remove({ email: typeof typed === "string" ? typed : "" });
      // Leads to the sign-in page, like any end of a session.
      await signOut();
    });
  }

  return (
    <Sheet id="delete" title={t("deleteTitle")}>
      <p className="mt-2">{t("deleteIntro")}</p>
      {asking ? (
        <form onSubmit={submit} noValidate>
          <TextField
            label={t("deleteLabel")}
            hint={t("deleteConfirm", { email })}
            name="email"
            type="email"
            autoComplete="off"
            autoFocus
            required
          />
          <ErrorMessage text={error && tProblem(error)} />
          <div className="mt-5 flex gap-3">
            <Button type="submit" look="confirmDanger" disabled={busy}>
              {busy ? t("deleting") : t("delete")}
            </Button>
            <Button disabled={busy} onClick={() => setAsking(false)}>
              {t("cancel")}
            </Button>
          </div>
        </form>
      ) : (
        <Button look="danger" onClick={() => setAsking(true)} className="mt-4">
          {t("deleteStart")}
        </Button>
      )}
    </Sheet>
  );
}
