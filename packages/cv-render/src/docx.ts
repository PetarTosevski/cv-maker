/** The CV as a Word file, with real headings and lists so it is easy to edit. */
import type { CvDocument, CvItem } from "@cv/core";
import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip as mm,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";

const FONT = "Arial";
const GREY = "444444";
const SIDE = mm(18);
const TEXT_WIDTH = mm(210) - 2 * SIDE;
const BULLETS = "bullets";

export function renderDocx(cv: CvDocument, { language }: { language: string }): Promise<Blob> {
  const children = [
    ...(cv.name === ""
      ? []
      : [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(cv.name)] })]),
    ...(cv.headline === "" ? [] : [new Paragraph({ children: [new TextRun(cv.headline)] })]),
    ...(cv.contact.length === 0
      ? []
      : [
          new Paragraph({
            children: [new TextRun({ text: cv.contact.join(" | "), color: GREY })],
          }),
        ]),
    ...(cv.summary ? [sectionTitle(cv.summary.title), new Paragraph(cv.summary.text)] : []),
    ...cv.sections.flatMap(({ title, inline, items }) => [
      sectionTitle(title),
      ...(inline
        ? [new Paragraph(items.map((item) => item.title).join(", "))]
        : items.flatMap(itemParagraphs)),
    ]),
  ];
  return Packer.toBlob(
    new Document({
      title: cv.name === "" ? "CV" : `${cv.name} - CV`,
      creator: cv.name,
      styles: {
        default: {
          document: {
            run: { font: FONT, size: 21, language: { value: language } },
            paragraph: { spacing: { line: 276 } },
          },
          title: {
            run: { font: FONT, size: 40, bold: true },
            paragraph: { spacing: { after: 40 } },
          },
          heading1: {
            run: { font: FONT, size: 25, bold: true, color: "000000" },
            paragraph: { spacing: { before: 240, after: 80 }, keepNext: true },
          },
          heading2: {
            run: { font: FONT, size: 21, bold: true, color: "000000" },
            paragraph: { spacing: { before: 100 }, keepNext: true },
          },
        },
      },
      numbering: {
        config: [
          {
            reference: BULLETS,
            levels: [
              {
                level: 0,
                format: LevelFormat.BULLET,
                text: "•",
                alignment: AlignmentType.LEFT,
                style: { paragraph: { indent: { left: mm(5), hanging: mm(4) } } },
              },
            ],
          },
        ],
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: mm(210), height: mm(297) },
              margin: { top: mm(16), bottom: mm(16), left: SIDE, right: SIDE },
            },
          },
          children,
        },
      ],
    }),
  );
}

function sectionTitle(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color: "222222" } },
    children: [new TextRun(text)],
  });
}

function itemParagraphs({ title, place, dates, statements }: CvItem): Paragraph[] {
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      // The dates sit at the right edge with a tab: a table would confuse hiring systems.
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
      children: [
        new TextRun(title),
        ...(dates === "" ? [] : [new TextRun({ text: `\t${dates}`, bold: false, color: GREY })]),
      ],
    }),
    ...(place === "" ? [] : [new Paragraph(place)]),
    ...statements.map(
      ({ text }) => new Paragraph({ text, numbering: { reference: BULLETS, level: 0 } }),
    ),
  ];
}
