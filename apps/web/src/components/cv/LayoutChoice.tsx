"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { CvLayout } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";

export function LayoutChoice({ cvId, layout }: { cvId: Id<"tailoredCvs">; layout: CvLayout }) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const id = useId();
  const setLayout = useMutation(api.cvs.setLayout);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  return (
    <div className="mt-8">
      <label htmlFor={id} className="block font-medium">
        {t("layout")}
      </label>
      <select
        id={id}
        value={layout}
        disabled={busy}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const chosen = CvLayout.parse(event.target.value);
          void save(() => setLayout({ id: cvId, layout: chosen }));
        }}
        className="mt-2 min-h-11 rounded border border-field bg-white px-3"
      >
        {CvLayout.options.map((option) => (
          <option key={option} value={option}>
            {t(option)}
          </option>
        ))}
      </select>
      <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
        {t("layoutHint")}
      </p>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
