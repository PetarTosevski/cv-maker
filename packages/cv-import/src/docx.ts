import { Buffer } from "node:buffer";
import mammoth from "mammoth";
import { startsWith, type CvFormat } from "./format.ts";

export const docx: CvFormat = {
  // A .docx is a zip; its first entry's name says which kind of zip it is.
  matches: (bytes) =>
    startsWith(bytes, "PK\u0003\u0004") && Buffer.from(bytes).includes("word/document.xml"),
  async text(bytes) {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return value;
  },
};
