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
  { job, language, photo }: { job: string; language: CvLanguage; photo: ArrayBuffer | null },
): Promise<CvFile> {
  // Large, and only needed here, so it is loaded on the first download.
  const { browserFonts, fileName, renderDocx, renderPdf } = await import("@cv/cv-render");
  const name = fileName(document, job, kind);
  const tag = LANGUAGE_TAG[language];
  if (kind === "docx") {
    return {
      blob: await renderDocx(document, {
        language: tag,
        photo: photo === null ? undefined : new Uint8Array(photo),
      }),
      name,
      pages: null,
    };
  }
  const picture = photo === null ? undefined : await toDataUrl(photo);
  const file = await renderPdf(document, { fonts: browserFonts, language: tag, photo: picture });
  return { ...file, name };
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

function toDataUrl(jpeg: ArrayBuffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("The photo could not be read"));
    reader.readAsDataURL(new Blob([jpeg], { type: "image/jpeg" }));
  });
}
