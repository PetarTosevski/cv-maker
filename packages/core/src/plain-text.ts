/**
 * A text reduced to its letters and digits, for comparing. PDFs break words
 * across lines and change dashes, quotes and spaces, none of which matter.
 */
export function plain(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}
