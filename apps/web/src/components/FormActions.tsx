import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import type { ProblemKey } from "@/lib/save-error";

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
      <div className="flex gap-3">
        <SubmitButton busy={busy}>{busy ? t("saving") : t("save")}</SubmitButton>
        <Button onClick={onCancel} className="mt-5">
          {t("cancel")}
        </Button>
      </div>
    </>
  );
}
