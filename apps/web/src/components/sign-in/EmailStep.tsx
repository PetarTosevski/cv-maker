"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { normalizeEmail } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { signInErrorKey, type SignInErrorKey } from "@/lib/sign-in-error";

export function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const t = useTranslations("SignIn");
  const tError = useTranslations("AuthError");
  const { signIn } = useAuthActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SignInErrorKey | null>(null);

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("email");
    const email = normalizeEmail(typeof typed === "string" ? typed : "");
    if (email === null) {
      setError("EMAIL_INVALID");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn("email-code", { email });
      onSent(email);
    } catch (cause) {
      setError(signInErrorKey(cause, "EMAIL_NOT_SENT"));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} noValidate>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-3 text-muted">{t("intro")}</p>
      <TextField label={t("email")} name="email" type="email" autoComplete="email" required />
      <ErrorMessage text={error && tError(error)} />
      <SubmitButton busy={busy}>{busy ? t("sending") : t("send")}</SubmitButton>
    </form>
  );
}
