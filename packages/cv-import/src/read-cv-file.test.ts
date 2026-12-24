import { readFileSync } from "node:fs";
import { isCvError, type CvErrorCode } from "@cv/core";
import { expect, it } from "vitest";
import { readCvFile } from "./index.ts";

const sample = (name: string) =>
  new Uint8Array(readFileSync(new URL(`../fixtures/${name}`, import.meta.url)));
const refusedWith = (code: CvErrorCode) => (error: unknown) => isCvError(error, code);

it.each([
  ["english.pdf", "Marketing Specialist, Vardar Foods"],
  ["english.docx", "Marketing Specialist, Vardar Foods"],
  ["macedonian.pdf", "Ги водев социјалните мрежи и го зголемив бројот на следачи"],
  ["macedonian.docx", "Универзитет „Св. Кирил и Методиј“"],
])("reads %s", async (name, expected) => {
  expect(await readCvFile(sample(name))).toContain(expected);
});

it("explains a scan", async () => {
  await expect(readCvFile(sample("scan.pdf"))).rejects.toSatisfy(refusedWith("FILE_HAS_NO_TEXT"));
});

it("explains a damaged file", async () => {
  const half = sample("english.docx").slice(0, 6_000);
  await expect(readCvFile(half)).rejects.toSatisfy(
    (e) => isCvError(e, "FILE_UNREADABLE") || isCvError(e, "FILE_TYPE_UNSUPPORTED"),
  );
  const broken = new TextEncoder().encode("%PDF-1.7 this is not really a PDF");
  await expect(readCvFile(broken)).rejects.toSatisfy(refusedWith("FILE_UNREADABLE"));
});

it("goes by the content, not the name", async () => {
  const text = new TextEncoder().encode("Elena Markova, marketing specialist. ".repeat(10));
  await expect(readCvFile(text)).rejects.toSatisfy(refusedWith("FILE_TYPE_UNSUPPORTED"));
});

it("refuses a very large file before opening it", async () => {
  const large = new Uint8Array(5 * 1024 * 1024);
  await expect(readCvFile(large)).rejects.toSatisfy(refusedWith("FILE_TOO_LARGE"));
});
