import { extractText, getDocumentProxy } from "unpdf";
import { startsWith, type CvFormat } from "./format.ts";

const MAX_PAGES = 30;

export const pdf: CvFormat = {
  matches: (bytes) => startsWith(bytes, "%PDF-"),
  async text(bytes) {
    // PDF.js may take over the memory it is given, so it gets a copy.
    const document = await getDocumentProxy(new Uint8Array(bytes), { stopAtErrors: true });
    try {
      // Too long for a CV: the page count goes through the same check as the text.
      if (document.numPages > MAX_PAGES) return "x".repeat(1_000_000);
      const { text } = await extractText(document, { mergePages: false });
      return text.join("\n");
    } finally {
      await document.loadingTask.destroy();
    }
  },
};
