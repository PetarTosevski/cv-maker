"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { Annotated, Note } from "@/components/Annotated";
import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { Sheet } from "@/components/Sheet";
import { importErrorKey } from "@/lib/import/import-error";
import { StoryForm } from "./StoryForm";
import { UploadButton } from "./UploadButton";

type Current = FunctionReturnType<typeof api.imports.current>;

/** Where the user's import is: not started, being read or failed. Checking it is `ImportReview`. */
export function ImportPanel({ current, filled }: { current: Current; filled: boolean }) {
  const t = useTranslations("Import");
  const tProfile = useTranslations("Profile");
  const tError = useTranslations("ImportError");
  const discard = useMutation(api.imports.discard);
  const state = current?.state;

  return (
    <Annotated
      note={
        <>
          {!filled && <Note title={tProfile("noCvTitle")}>{tProfile("noCvText")}</Note>}
          <Note title={t("fileTitle")}>{t("privacy")}</Note>
        </>
      }
    >
      <Sheet id="import" title={t("title")}>
        <div className="mt-2">
          {state?.kind === "reading" ? (
            <Message kind="working" role="status">
              {t("reading")}
            </Message>
          ) : current && state?.kind === "failed" ? (
            <Message kind="problem" role="alert">
              <p>{tError(importErrorKey(state.code))}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <UploadButton label={t("another")} />
                <Button onClick={() => void discard({ id: current.id })}>{t("dismiss")}</Button>
              </div>
            </Message>
          ) : (
            <>
              <p className="mb-3">{t("intro")}</p>
              <UploadButton label={t("choose")} look={filled ? "secondary" : "primary"} />
              <StoryForm />
            </>
          )}
        </div>
      </Sheet>
    </Annotated>
  );
}
