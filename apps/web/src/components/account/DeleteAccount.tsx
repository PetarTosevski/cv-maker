"use client";

import { api } from "@cv/backend/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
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
    <section aria-labelledby="delete" className="mt-10 max-w-prose border-t border-line pt-5">
      <h2 id="delete" className="text-xl font-semibold">
        {t("deleteTitle")}
      </h2>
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
          <div className="mt-5 flex items-baseline gap-6">
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded bg-danger px-5 font-medium text-white disabled:opacity-70"
            >
              {busy ? t("deleting") : t("delete")}
            </button>
            <TextButton disabled={busy} onClick={() => setAsking(false)}>
              {t("cancel")}
            </TextButton>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="mt-3 min-h-11 rounded border border-danger px-5 font-medium text-danger"
        >
          {t("deleteStart")}
        </button>
      )}
    </section>
  );
}
