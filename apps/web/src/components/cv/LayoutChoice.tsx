"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { CvLayout } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { ChoiceField } from "@/components/ChoiceField";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";

export function LayoutChoice({ cvId, layout }: { cvId: Id<"tailoredCvs">; layout: CvLayout }) {
  const t = useTranslations("Cv");
  const tHint = useTranslations("LayoutHint");
  const tProblem = useTranslations("Problem");
  const setLayout = useMutation(api.cvs.setLayout);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  return (
    <ChoiceField
      label={t("layout")}
      hint={tHint(layout)}
      value={layout}
      options={CvLayout.options.map((value) => ({ value, label: t(value) }))}
      busy={busy}
      onChoose={(value) => void save(() => setLayout({ id: cvId, layout: value }))}
    >
      <ErrorMessage text={error && tProblem(error)} />
    </ChoiceField>
  );
}
