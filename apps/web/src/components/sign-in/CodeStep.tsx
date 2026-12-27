"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Annotated, Note } from "@/components/Annotated";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { signInErrorKey, type SignInErrorKey } from "@/lib/sign-in-error";

export function CodeStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const t = useTranslations("SignIn");
  const tError = useTranslations("AuthError");
  const { signIn } = useAuthActions();
  const [busy, setBusy] = useState(false);
  const [sentAgain, setSentAgain] = useState(false);
  const [error, setError] = useState<SignInErrorKey | null>(null);

  async function verify(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("code");
    // People paste codes with spaces around or inside them.
    const code = typeof typed === "string" ? typed.replace(/\s/g, "") : "";
    setBusy(true);
    setError(null);
    try {
      const { signingIn } = await signIn("email-code", { email, code });
      // SignInFlow moves on as soon as the page is signed in.
      if (signingIn) return;
      setError("CODE_WRONG");
    } catch (cause) {
      setError(signInErrorKey(cause, "CODE_WRONG"));
    }
    setBusy(false);
  }

  async function sendAgain() {
    setBusy(true);
    setError(null);
    setSentAgain(false);
    try {
      await signIn("email-code", { email });
      setSentAgain(true);
    } catch (cause) {
      setError(signInErrorKey(cause, "EMAIL_NOT_SENT"));
    }
    setBusy(false);
  }

  return (
    <Annotated note={<Note>{t("spam")}</Note>}>
      <form
        onSubmit={verify}
        noValidate
        className="max-w-xl border border-rule-soft bg-paper p-4 sm:p-8"
      >
        <p className="text-sm font-semibold text-ink-quiet">{t("step", { number: 2 })}</p>
        <h1 className="type-title mt-2">{t("codeTitle")}</h1>
        <p className="mt-3">{t("codeIntro", { email })}</p>
        <TextField
          label={t("code")}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          className="mt-2 min-h-13 w-48 rounded border border-field px-3 text-2xl tracking-[0.2em] aria-invalid:border-problem"
          autoFocus
          required
        />
        <p role="status" className="mt-2 text-sm text-ink-quiet">
          {sentAgain && t("sentAgain")}
        </p>
        <ErrorMessage text={error && tError(error)} />
        <div className="flex flex-wrap items-baseline gap-x-6">
          <SubmitButton busy={busy}>{busy ? t("verifying") : t("verify")}</SubmitButton>
          <TextButton disabled={busy} onClick={() => void sendAgain()}>
            {t("sendAgain")}
          </TextButton>
          <TextButton onClick={onChangeEmail}>{t("changeEmail")}</TextButton>
        </div>
      </form>
    </Annotated>
  );
}
