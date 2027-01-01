/** The CV as a Word file, with real headings and lists so it is easy to edit. */
import type { CvDocument, CvItem, CvPart } from "@cv/core";
import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip as mm,
  Document,
  HeadingLevel,
  HorizontalPositionAlign,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
} from "docx";
import { contactLines } from "./contact-lines.ts";

const FONT = "Arial";
const GREY = "444444";
const SIDE = mm(18);
const TEXT_WIDTH = mm(210) - 2 * SIDE;
const BULLETS = "bullets";

export function renderDocx(
  cv: CvDocument,
  { language, photo }: { language: string; photo?: Uint8Array | undefined },
): Promise<Blob> {
  const children = [
    ...(photo === undefined ? [] : [photoParagraph(photo)]),
    ...(cv.name === ""
      ? []
      : [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(cv.name)] })]),
    ...(cv.headline === "" ? [] : [new Paragraph({ children: [new TextRun(cv.headline)] })]),
    ...contactLines(cv).map(
      (text) => new Paragraph({ children: [new TextRun({ text, color: GREY })] }),
    ),
    ...(cv.summary ? [sectionTitle(cv.summary.title), new Paragraph(cv.summary.text)] : []),
    ...cv.sections.flatMap(({ title, inline, items }) => [
      sectionTitle(title),
      ...(inline
        ? [new Paragraph(items.map((item) => item.title).join(", "))]
        : items.flatMap(itemParagraphs)),
    ]),
    ...(cv.privacyLine === null
      ? []
      : [
          new Paragraph({
            spacing: { before: 320 },
            children: [new TextRun({ text: cv.privacyLine, size: 16, color: GREY })],
          }),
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
          heading3: {
            run: { font: FONT, size: 21, bold: true, color: "000000" },
            paragraph: { spacing: { before: 60 }, keepNext: true },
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

/** The entry, then each client it was for under a smaller heading. */
function itemParagraphs(item: CvItem): Paragraph[] {
  return [
    ...blockParagraphs(item, HeadingLevel.HEADING_2, item.place),
    ...item.parts.flatMap((part) => blockParagraphs(part, HeadingLevel.HEADING_3, "")),
  ];
}

function blockParagraphs(
  { title, context, dates, statements }: CvItem | CvPart,
  heading: typeof HeadingLevel.HEADING_2 | typeof HeadingLevel.HEADING_3,
  place: string,
): Paragraph[] {
  return [
    new Paragraph({
      heading,
      // The dates sit at the right edge with a tab: a table would confuse hiring systems.
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
      children: [
        new TextRun(title),
        ...(dates === "" ? [] : [new TextRun({ text: `\t${dates}`, bold: false, color: GREY })]),
      ],
    }),
    // Up to its first line an entry stays on one page, and no line is cut in two.
    ...[place, context]
      .filter((text) => text !== "")
      .map((text) => new Paragraph({ text, keepNext: statements.length > 0 })),
    ...statements.map(
      ({ text }) =>
        new Paragraph({ text, keepLines: true, numbering: { reference: BULLETS, level: 0 } }),
    ),
  ];
}

/** Floats at the top right, so the text beside it stays ordinary text. */
function photoParagraph(data: Uint8Array): Paragraph {
  return new Paragraph({
    children: [
      new ImageRun({
        type: "jpg",
        data,
        transformation: { width: 113, height: 142 },
        floating: {
          horizontalPosition: {
            relative: HorizontalPositionRelativeFrom.MARGIN,
            align: HorizontalPositionAlign.RIGHT,
          },
          verticalPosition: { relative: VerticalPositionRelativeFrom.MARGIN, offset: 0 },
          wrap: { type: TextWrappingType.SQUARE },
        },
      }),
    ],
  });
}
