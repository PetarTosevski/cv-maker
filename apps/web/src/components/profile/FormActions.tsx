import { useTranslations } from "next-intl";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextButton } from "@/components/TextButton";
import type { ProblemKey } from "@/lib/profile/save-error";

/** Save, cancel, and why the last save failed. */
export function FormActions({
  busy,
  error,
  onCancel,
}: {
  busy: boolean;
  error: ProblemKey | null;
  onCancel: () => void;
}) {
  const t = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  return (
    <>
      <ErrorMessage text={error && tProblem(error)} />
      <div className="flex items-baseline gap-6">
        <SubmitButton busy={busy}>{busy ? t("saving") : t("save")}</SubmitButton>
        <TextButton onClick={onCancel}>{t("cancel")}</TextButton>
      </div>
    </>
  );
}
