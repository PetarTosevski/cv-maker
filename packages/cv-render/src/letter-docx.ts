/** The cover letter as a Word file, so it is easy to change before sending. */
import type { CvDocument } from "@cv/core";
import {
  convertMillimetersToTwip as mm,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { contactLines } from "./contact-lines.ts";
import { paragraphsOf } from "./letter-text.ts";

const FONT = "Arial";
const GREY = "444444";

export function renderLetterDocx(
  sender: CvDocument,
  text: string,
  { language, title }: { language: string; title: string },
): Promise<Blob> {
  const contact = contactLines(sender);
  const children = [
    ...(sender.name === ""
      ? []
      : [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(sender.name)] })]),
    ...contact.map(
      (line, index) =>
        new Paragraph({
          spacing: { after: index === contact.length - 1 ? 480 : 0 },
          children: [new TextRun({ text: line, color: GREY })],
        }),
    ),
    ...paragraphsOf(text).map(
      (paragraph) =>
        new Paragraph({
          spacing: { after: 200 },
          // A line break inside a paragraph, as between the closing and the name, stays.
          children: paragraph
            .split("\n")
            .map((line, index) => new TextRun({ text: line.trim(), break: index === 0 ? 0 : 1 })),
        }),
    ),
  ];
  return Packer.toBlob(
    new Document({
      title,
      creator: sender.name,
      styles: {
        default: {
          document: {
            run: { font: FONT, size: 22, language: { value: language } },
            paragraph: { spacing: { line: 300 } },
          },
          title: {
            run: { font: FONT, size: 40, bold: true },
            paragraph: { spacing: { after: 40 } },
          },
        },
      },
      sections: [
        {
          properties: {
            page: { margin: { top: mm(22), bottom: mm(22), left: mm(24), right: mm(24) } },
          },
          children,
        },
      ],
    }),
  );
}
