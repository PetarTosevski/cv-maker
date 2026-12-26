import type { CvDocument } from "@cv/core";

/** A name an employer can recognise, without characters that file systems refuse. */
export function fileName({ name }: CvDocument, job: string, extension: "pdf" | "docx"): string {
  const safe = (text: string) =>
    text
      .replace(/[^\p{L}\p{M}\p{N} .&()-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
  const base = [safe(name), "CV", safe(job)].filter(Boolean).join(" - ");
  return `${base.replace(/[. ]+$/, "")}.${extension}`;
}
