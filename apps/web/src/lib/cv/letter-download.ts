import type { CvDocument } from "@cv/core";
import type { CvLanguage } from "@cv/protocol";
import type { FileKind } from "./download";

const LANGUAGE_TAG: Record<CvLanguage, string> = { en: "en-GB", mk: "mk-MK" };
/** In the language of the letter, because the employer sees the name of the file. */
const WHAT: Record<CvLanguage, string> = { en: "Cover letter", mk: "Мотивациско писмо" };

/** Makes the letter's file in the browser, under the same top as the CV. */
export async function createLetterFile(
  kind: FileKind,
  sender: CvDocument,
  text: string,
  { job, language }: { job: string; language: CvLanguage },
): Promise<{ blob: Blob; name: string }> {
  // Large, and only needed here, so it is loaded on the first download.
  const { browserFonts, fileName, renderLetterDocx, renderLetterPdf } =
    await import("@cv/cv-render");
  const what = WHAT[language];
  const name = fileName(sender, job, kind, what);
  const title = [sender.name, what].filter(Boolean).join(" - ");
  const options = { language: LANGUAGE_TAG[language], title };
  const blob =
    kind === "docx"
      ? await renderLetterDocx(sender, text, options)
      : await renderLetterPdf(sender, text, { ...options, fonts: browserFonts });
  return { blob, name };
}
