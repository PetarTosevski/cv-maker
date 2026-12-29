"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import type { CvDocument } from "@cv/core";
import { LetterText, type CoverLetter, type CvLanguage } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Icon } from "@/components/Icon";
import { Message } from "@/components/Message";
import { TextButton } from "@/components/TextButton";
import { TextArea } from "@/components/TextField";
import type { FileKind } from "@/lib/cv/download";
import { createLetterFile } from "@/lib/cv/letter-download";
import { saveFile } from "@/lib/save-file";
import { useSave } from "@/lib/use-save";

/** The letter as text the user can change, what to check in it, and its files. */
export function LetterEditor({
  cvId,
  letter,
  sender,
  job,
  language,
  writing,
  onWriteAgain,
}: {
  cvId: Id<"tailoredCvs">;
  letter: CoverLetter;
  sender: CvDocument;
  job: string;
  language: CvLanguage;
  writing: boolean;
  onWriteAgain: () => void;
}) {
  const t = useTranslations("Letter");
  const tCv = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const saveText = useMutation(api.letters.save);
  const confirm = useMutation(api.letters.confirm);
  const [text, setText] = useState(letter.text);
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const changed = text.trim() !== letter.text;
  const valid = LetterText.safeParse(text).success;
  const locked = letter.doubts.length > 0 || changed;

  async function download(kind: FileKind) {
    setMaking(true);
    setFailed(false);
    try {
      saveFile(await createLetterFile(kind, sender, letter.text, { job, language }));
    } catch (cause) {
      console.error(cause);
      setFailed(true);
    }
    setMaking(false);
  }

  return (
    <>
      {letter.doubts.length > 0 && (
        <div className="mt-3">
          <Message kind="check" role="alert">
            <p className="font-semibold">{t("doubtsTitle")}</p>
            <p className="mt-1">{t("doubtsIntro")}</p>
            <ul className="mt-2 list-disc pl-5">
              {letter.doubts.map((doubt) => (
                <li key={doubt}>“{doubt}”</li>
              ))}
            </ul>
            <Button className="mt-3" disabled={busy} onClick={() => save(() => confirm({ cvId }))}>
              {t("confirm")}
            </Button>
          </Message>
        </div>
      )}
      <TextArea
        label={t("text")}
        hint={t("textHint")}
        problem={valid ? undefined : tProblem(text.trim() === "" ? "REQUIRED" : "TOO_LONG")}
        rows={18}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          look="primary"
          disabled={busy || !changed || !valid}
          onClick={() => save(() => saveText({ cvId, text }))}
        >
          {t("save")}
        </Button>
        {(["pdf", "docx"] as const).map((kind) => (
          <Button
            key={kind}
            look="secondary"
            disabled={making || locked}
            onClick={() => void download(kind)}
            className={locked ? "border-dashed" : ""}
          >
            {locked && <Icon name="lock" />}
            {t(kind)}
          </Button>
        ))}
        <TextButton disabled={writing} onClick={onWriteAgain}>
          {t("again")}
        </TextButton>
      </div>
      <p role="status" className="mt-2 text-sm text-ink-quiet">
        {letter.doubts.length > 0 ? t("lockedDoubts") : changed ? t("lockedUnsaved") : t("ready")}
      </p>
      <ErrorMessage text={failed ? tCv("downloadFailed") : error && tProblem(error)} />
    </>
  );
}
