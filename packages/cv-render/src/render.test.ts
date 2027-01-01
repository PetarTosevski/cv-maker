import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { CvDocument } from "@cv/core";
import { readCvFile } from "@cv/cv-import";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";
import { fileName, renderDocx, renderLetterDocx, renderLetterPdf, renderPdf } from "./index.ts";

const font = (name: string) => fileURLToPath(new URL(`../fonts/${name}`, import.meta.url));
const fonts = {
  regular: font("LiberationSans-Regular.ttf"),
  bold: font("LiberationSans-Bold.ttf"),
};
const statement = (id: string, text: string) => ({ id, text });
const ALPHABET = "АБВГДЃЕЖЗЅИЈКЛЉМНЊОПРСТЌУФХЦЧЏШ абвгдѓежзѕијклљмнњопрстќуфхцчџш ѐѝ „“–";

const macedonian: CvDocument = {
  name: "Елена Маркова",
  headline: "Специјалист за маркетинг",
  contact: [
    { label: "Е-пошта", value: "elena@example.com" },
    { label: "Телефон", value: "+389 70 000 001" },
    { label: "Место", value: "Скопје" },
  ],
  contactAsList: false,
  photo: false,
  privacyLine: null,
  summary: { title: "Профил", text: "Продавач со искуство во работа со клиенти." },
  sections: [
    {
      kind: "job",
      title: "Работно искуство",
      inline: false,
      items: [
        {
          id: "a",
          title: "Продавач",
          place: "Книжарница Буква",
          context: "Клиент: најголемата книжарница во градот.",
          dates: "03/2016 – денес",
          statements: [
            statement("1", "Обучив двајца нови колеги и ги нарачував книгите за 9.500 ден."),
            statement("2", ALPHABET),
          ],
          parts: [
            {
              id: "b",
              title: "Нова Банка",
              context: "Банка со 40 филијали.",
              dates: "2020 – 2021",
              statements: [statement("3", "Ги тестирав плаќањата")],
            },
          ],
        },
      ],
    },
    {
      kind: "skill",
      title: "Вештини",
      inline: true,
      items: ["Excel", "office files", "ѓубре"].map((title) => ({
        id: title,
        title,
        place: "",
        context: "",
        dates: "",
        statements: [],
        parts: [],
      })),
    },
  ],
};
const inOrder = [
  "Елена Маркова",
  "Специјалист за маркетинг",
  "elena@example.com | +389 70 000 001 | Скопје",
  "Профил",
  "Продавач со искуство",
  "Работно искуство",
  "Продавач",
  "03/2016 – денес",
  "Книжарница Буква",
  "Клиент: најголемата книжарница во градот.",
  "Обучив двајца нови колеги",
  ALPHABET.slice(0, 31),
  "Нова Банка",
  "2020 – 2021",
  "Банка со 40 филијали.",
  "Ги тестирав плаќањата",
  "Вештини",
  "Excel, office files, ѓубре",
];

/** Reads the file back the way a hiring system would, and finds the texts one after another. */
async function expectReadable(blob: Blob) {
  const text = await readCvFile(new Uint8Array(await blob.arrayBuffer()));
  const flat = text.replace(/\s+/g, " ");
  let from = 0;
  for (const part of inOrder) {
    const at = flat.indexOf(part, from);
    expect(at, `"${part}" after position ${from} in: ${flat}`).toBeGreaterThanOrEqual(from);
    from = at + part.length;
  }
  return flat;
}

describe("PDF", () => {
  it("can be read back in the right order, with every Macedonian letter", async () => {
    const { blob, pages } = await renderPdf(macedonian, { fonts, language: "mk" });
    const text = await expectReadable(blob);
    for (const letter of ALPHABET.replace(/\s/g, "")) expect(text).toContain(letter);
    expect(pages).toBe(1);
  });

  it("counts its pages", async () => {
    const [work] = macedonian.sections;
    const items = Array.from({ length: 25 }, (_, n) => ({
      ...work!.items[0]!,
      id: String(n),
      parts: [],
    }));
    const long = { ...macedonian, sections: [{ ...work!, items }] };
    const { pages } = await renderPdf(long, { fonts, language: "mk" });
    expect(pages).toBe(3);
  });
});

it("the Word file can be read back in the right order", async () => {
  await expectReadable(await renderDocx(macedonian, { language: "mk-MK" }));
});

it("names the file after the person and the job", () => {
  expect(fileName(macedonian, "Shop manager / Skopje?", "pdf")).toBe(
    "Елена Маркова - CV - Shop manager Skopje.pdf",
  );
});

it("can put the contact details under each other", async () => {
  const { blob } = await renderPdf(
    { ...macedonian, contactAsList: true },
    { fonts, language: "mk" },
  );
  const text = await readCvFile(new Uint8Array(await blob.arrayBuffer()));
  expect(text).toContain("Е-пошта: elena@example.com\nТелефон: +389 70 000 001\nМесто: Скопје");
});

describe("with a photo and a privacy line", () => {
  const bytes = readFileSync(new URL("../fixtures/photo.jpg", import.meta.url));
  const cv = { ...macedonian, photo: true, privacyLine: "Autorizzo il trattamento" };

  it("the PDF holds the picture and stays readable", async () => {
    const photo = `data:image/jpeg;base64,${bytes.toString("base64")}`;
    const { blob, pages } = await renderPdf(cv, { fonts, language: "mk", photo });
    expect(await expectReadable(blob)).toContain("Autorizzo il trattamento");
    expect(pages).toBe(1);
    const plain = await renderPdf(cv, { fonts, language: "mk" });
    expect(blob.size).toBeGreaterThan(plain.blob.size + bytes.length / 2);
  });

  it("so does the Word file", async () => {
    const blob = await renderDocx(cv, { language: "mk-MK", photo: new Uint8Array(bytes) });
    expect(await expectReadable(blob)).toContain("Autorizzo il trattamento");
  });
});

describe("a cover letter", () => {
  const text =
    "Почитувани,\n\nСе пријавувам за работното место Продавач. Во книжарницата Буква услужував по 40 клиенти дневно.\n\nСо почит,\nЕлена Маркова";
  const title = "Елена Маркова - Мотивациско писмо";
  const expected = [
    "Елена Маркова",
    "elena@example.com | +389 70 000 001 | Скопје",
    "Почитувани,",
    "услужував по 40 клиенти дневно.",
    "Со почит,",
  ];

  it("is a PDF with the sender on top and every paragraph as text", async () => {
    const blob = await renderLetterPdf(macedonian, text, { fonts, language: "mk-MK", title });
    // Lines wrap where the page is full, which is no part of the text.
    const read = (await readCvFile(new Uint8Array(await blob.arrayBuffer()))).replace(/\s+/g, " ");
    for (const part of expected) expect(read).toContain(part);
    expect(read).not.toContain("Работно искуство");
  });

  it("is a Word file with the same text", async () => {
    const blob = await renderLetterDocx(macedonian, text, { language: "mk-MK", title });
    const read = await readCvFile(new Uint8Array(await blob.arrayBuffer()));
    for (const part of expected) expect(read).toContain(part);
  });

  it("gets a file name that says what it is", () => {
    expect(fileName(macedonian, "Продавач", "pdf", "Мотивациско писмо")).toBe(
      "Елена Маркова - Мотивациско писмо - Продавач.pdf",
    );
  });
});

describe("where a page ends", () => {
  /** A CV whose second section starts wherever `lines` lines of the first one push it. */
  const pushedDown = (lines: number): CvDocument => ({
    ...macedonian,
    summary: null,
    sections: [
      {
        kind: "job",
        title: "Work experience",
        inline: false,
        items: [
          {
            id: "job",
            title: "Shop assistant",
            place: "Bukva",
            context: "",
            dates: "2016 – 2020",
            statements: Array.from({ length: lines }, (_, n) =>
              statement(`s${n}`, `Served customers on day ${n + 1}`),
            ),
            parts: [],
          },
        ],
      },
      {
        kind: "project",
        title: "Projects",
        inline: false,
        items: [
          {
            id: "shop",
            title: "Online shop",
            place: "For a painter",
            context: "A shop for original artworks.",
            dates: "2025",
            statements: [statement("p1", "Built the admin area"), statement("p2", "Took payments")],
            parts: [],
          },
        ],
      },
      {
        kind: "skill",
        title: "Skills",
        inline: true,
        items: [
          { id: "x", title: "Excel", place: "", context: "", dates: "", statements: [], parts: [] },
        ],
      },
    ],
  });

  it("never leaves a section title without the start of what it is about", async () => {
    // Every place the second section can start around the end of the first page.
    for (let lines = 30; lines <= 44; lines++) {
      const { blob } = await renderPdf(pushedDown(lines), { fonts, language: "en-GB" });
      const pdf = await getDocumentProxy(new Uint8Array(await blob.arrayBuffer()));
      const { text } = await extractText(pdf, { mergePages: false });
      const page = text.find((one) => one.includes("Projects"));
      expect(page, `${lines} lines`).toContain("Built the admin area");
      const skills = text.find((one) => one.includes("Skills"));
      expect(skills, `${lines} lines`).toContain("Excel");
    }
  }, 30_000);
});
