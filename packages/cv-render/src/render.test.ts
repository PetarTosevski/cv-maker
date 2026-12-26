import { fileURLToPath } from "node:url";
import type { CvDocument } from "@cv/core";
import { readCvFile } from "@cv/cv-import";
import { describe, expect, it } from "vitest";
import { fileName, renderDocx, renderPdf } from "./index.ts";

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
  contact: ["elena@example.com", "+389 70 000 001", "Скопје"],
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
          dates: "03/2016 – денес",
          statements: [
            statement("1", "Обучив двајца нови колеги и ги нарачував книгите за 9.500 ден."),
            statement("2", ALPHABET),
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
        dates: "",
        statements: [],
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
  "Обучив двајца нови колеги",
  ALPHABET.slice(0, 31),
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
    const items = Array.from({ length: 25 }, (_, n) => ({ ...work!.items[0]!, id: String(n) }));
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
