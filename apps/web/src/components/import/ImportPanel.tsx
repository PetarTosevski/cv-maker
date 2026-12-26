"use client";

import { api } from "@cv/backend/api";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { TextButton } from "@/components/TextButton";
import { importErrorKey } from "@/lib/import/import-error";
import { ImportReview } from "./ImportReview";
import { StoryForm } from "./StoryForm";
import { UploadButton } from "./UploadButton";

export type Profile = FunctionReturnType<typeof api.profile.get>;

/** Where the user's import is: not started, being read, failed, or ready to check. */
export function ImportPanel({ profile }: { profile: Profile }) {
  const t = useTranslations("Import");
  const tError = useTranslations("ImportError");
  const current = useQuery(api.imports.current, {});
  const discard = useMutation(api.imports.discard);

  if (current === undefined) return null;
  if (current?.state.kind === "ready") {
    return (
      <ImportReview
        key={current.id}
        id={current.id}
        proposal={current.state.proposal}
        profile={profile}
      />
    );
  }
  return (
    <section aria-labelledby="import" className="mt-8 max-w-prose">
      <h2 id="import" className="text-xl font-semibold">
        {t("title")}
      </h2>
      {current?.state.kind === "reading" ? (
        <p role="status" className="mt-2">
          {t("reading")}
        </p>
      ) : current?.state.kind === "failed" ? (
        <>
          <p role="alert" className="mt-2 text-danger">
            {tError(importErrorKey(current.state.code))}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-6">
            <UploadButton label={t("another")} />
            <TextButton onClick={() => void discard({ id: current.id })}>{t("dismiss")}</TextButton>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2">{t("intro")}</p>
          <p className="mt-2 text-sm text-muted">{t("privacy")}</p>
          <div className="mt-3">
            <UploadButton label={t("choose")} />
          </div>
          <StoryForm />
        </>
      )}
    </section>
  );
}
