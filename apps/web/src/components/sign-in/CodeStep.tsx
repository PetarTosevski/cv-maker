"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { useRouter } from "@/i18n/navigation";
import { signInErrorKey, type SignInErrorKey } from "@/lib/sign-in-error";

export function CodeStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const t = useTranslations("SignIn");
  const tError = useTranslations("AuthError");
  const { signIn } = useAuthActions();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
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
      if (signingIn) {
        router.replace("/profile");
        return;
      }
      setError("CODE_WRONG");
    } catch (cause) {
      setError(signInErrorKey(cause, "CODE_WRONG"));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={verify} noValidate>
      <h1 className="text-3xl font-semibold">{t("codeTitle")}</h1>
      <p className="mt-3 text-muted">{t("codeIntro", { email })}</p>
      <TextField
        label={t("code")}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        required
      />
      <ErrorMessage text={error && tError(error)} />
      <div className="flex flex-wrap items-baseline gap-x-6">
        <SubmitButton busy={busy}>{busy ? t("verifying") : t("verify")}</SubmitButton>
        <button
          type="button"
          onClick={onChangeEmail}
          className="min-h-11 text-accent underline-offset-4 hover:underline"
        >
          {t("changeEmail")}
        </button>
      </div>
    </form>
  );
}
