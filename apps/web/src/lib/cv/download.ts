import type { CvDocument } from "@cv/core";
import type { CvLanguage } from "@cv/protocol";

export type FileKind = "pdf" | "docx";

interface CvFile {
  blob: Blob;
  name: string;
  /** Known only for a PDF. */
  pages: number | null;
}

const LANGUAGE_TAG: Record<CvLanguage, string> = { en: "en-GB", mk: "mk-MK" };

export async function createCvFile(
  kind: FileKind,
  document: CvDocument,
  { job, language }: { job: string; language: CvLanguage },
): Promise<CvFile> {
  // Large, and only needed here, so it is loaded on the first download.
  const { browserFonts, fileName, renderDocx, renderPdf } = await import("@cv/cv-render");
  const name = fileName(document, job, kind);
  const tag = LANGUAGE_TAG[language];
  if (kind === "docx") {
    return { blob: await renderDocx(document, { language: tag }), name, pages: null };
  }
  return { ...(await renderPdf(document, { fonts: browserFonts, language: tag })), name };
}

export function saveFile({ blob, name }: CvFile): void {
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address for a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
