"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";
import type { Job } from "./JobsPage";

/** Makes a CV for every job that has none yet. */
export function MakeAllButton({ jobs }: { jobs: Job[] }) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const make = useMutation(api.cvs.make);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  if (jobs.length < 2) return <ErrorMessage text={error && tProblem(error)} />;
  return (
    <div className="mt-8">
      <Button
        look="primary"
        disabled={busy}
        onClick={() =>
          save(async () => {
            // One after another, so a limit that is reached stops the rest.
            for (const { id } of jobs) await make({ targetId: id });
          })
        }
      >
        {t("makeAll", { count: jobs.length })}
      </Button>
      <p className="mt-2 max-w-prose text-sm text-ink-quiet">{t("privacy")}</p>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
