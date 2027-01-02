"use client";

import type { TargetCountry } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { AddJobsForm } from "@/components/jobs/AddJobsForm";

/** Adds a job the user found on another website, mostly by its link. */
export function AddFromElsewhere({ country }: { country: TargetCountry | undefined }) {
  const t = useTranslations("Find");
  const [added, setAdded] = useState(false);
  return (
    <div className="mt-12">
      <p className="max-w-prose text-lg">{t("elsewhere")}</p>
      <AddJobsForm startWith="link" country={country} onAdded={() => setAdded(true)} />
      {added && (
        <p role="status" className="mt-2 flex items-center gap-2 font-semibold text-done">
          <Icon name="full" />
          {t("added")}
        </p>
      )}
    </div>
  );
}
