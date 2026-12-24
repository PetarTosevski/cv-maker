import { CvError } from "@cv/core";
import { docx } from "./docx.ts";
import type { CvFormat } from "./format.ts";
import { pdf } from "./pdf.ts";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** About twenty full pages. */
const MAX_TEXT = 60_000;
/** Less than this is a scan with a stray word or two. */
const MIN_LETTERS = 80;

const FORMATS: readonly CvFormat[] = [pdf, docx];

/** The text of an uploaded CV, or a CvError that says what is wrong with the file. */
export async function readCvFile(bytes: Uint8Array): Promise<string> {
  if (bytes.length > MAX_FILE_BYTES) throw new CvError("FILE_TOO_LARGE");
  const format = FORMATS.find((candidate) => candidate.matches(bytes));
  if (format === undefined) throw new CvError("FILE_TYPE_UNSUPPORTED");
  const text = await format.text(bytes).catch((cause: unknown) => {
    throw new CvError("FILE_UNREADABLE", { cause });
  });
  if ((text.match(/\p{L}/gu) ?? []).length < MIN_LETTERS) throw new CvError("FILE_HAS_NO_TEXT");
  if (text.length > MAX_TEXT) throw new CvError("CV_TOO_LONG");
  return text;
}
