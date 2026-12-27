"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { CvLayout } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { RadioChoice } from "@/components/RadioChoice";
import { saveErrorKey, type ProblemKey } from "@/lib/save-error";

export function LayoutChoice({ cvId, layout }: { cvId: Id<"tailoredCvs">; layout: CvLayout }) {
  const t = useTranslations("Cv");
  const tHint = useTranslations("LayoutHint");
  const tProblem = useTranslations("Problem");
  const setLayout = useMutation(api.cvs.setLayout);
  // Shows the choice at once; a failed save puts it back.
  const [chosen, setChosen] = useState(layout);
  const [error, setError] = useState<ProblemKey | null>(null);

  function choose(next: CvLayout) {
    setChosen(next);
    setError(null);
    setLayout({ id: cvId, layout: next }).catch((cause: unknown) => {
      setChosen(layout);
      setError(saveErrorKey(cause));
    });
  }

  return (
    <div>
      <RadioChoice
        title={t("layout")}
        value={chosen}
        options={CvLayout.options.map((value) => ({
          value,
          label: t(value),
          hint: tHint(value),
        }))}
        onChoose={choose}
      />
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
