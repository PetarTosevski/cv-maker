// Makes the sample CVs the tests read. The people in them are invented.
// The results are committed; run again only to change them:
//
//   node scripts/make-sample-cvs.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { URL } from "node:url";

const from = (path) => createRequire(new URL(path, import.meta.url));
const { chromium } = from("../apps/web/package.json")("@playwright/test");
const { Document, HeadingLevel, Packer, Paragraph } = from("../packages/cv-import/package.json")(
  "docx",
);

const OUT = new URL("../packages/cv-import/fixtures/", import.meta.url);

/** `# ` is the name, `## ` a heading, `- ` a bullet. */
const ENGLISH = `# Elena Markova
elena.markova@example.com | +389 70 000 001 | Skopje, North Macedonia
## Work experience
Marketing Specialist, Vardar Foods
March 2021 - present
- Ran the company's social media and grew followers from 2,000 to 9,500
- Planned four product launches with the sales team
Shop Assistant, Bukva Bookshop
2017 - 2019
- Served customers and trained two new colleagues
## Education
BSc in Economics, Ss. Cyril and Methodius University
2013 - 2017
## Skills
Google Analytics, Copywriting, Canva
## Languages
Macedonian (native), English (C1)`;

const MACEDONIAN = `# Елена Маркова
elena.markova@example.com | +389 70 000 001 | Скопје, Северна Македонија
## Работно искуство
Специјалист за маркетинг, Вардар Фудс
март 2021 - денес
- Ги водев социјалните мрежи и го зголемив бројот на следачи од 2.000 на 9.500
- Испланирав четири промоции на нови производи со продажниот тим
Продавач, Книжарница Буква
2017 - 2019
- Работев со клиенти и обучив двајца нови колеги
## Образование
Диплома по економија, Универзитет „Св. Кирил и Методиј“
2013 - 2017
## Вештини
Google Analytics, пишување текстови, Canva
## Јазици
Македонски (мајчин јазик), англиски (C1)`;

const ACADEMIC = `# Ivan Stojanov
ivan.stojanov@example.com | Skopje, North Macedonia
## Education
PhD in Linguistics, Ss. Cyril and Methodius University
2016 - 2020
## Academic positions
Assistant Professor, Ss. Cyril and Methodius University
October 2020 - present
- Teach two courses on dialects to undergraduate students
## Publications
Stojanov, I. (2021). Vowel change in the dialects of Ohrid. Journal of Balkan Linguistics, 14(2), 33-58.
Stojanov, I. and Petrova, M. (2019). Counting words in village speech. Proceedings of the Skopje Dialect Conference.
## Languages
Macedonian (native), English (C2)`;

const lines = (cv) =>
  cv.split("\n").map((line) => {
    const [, mark = "", text] = /^(# |## |- )?(.*)$/.exec(line);
    return { tag: { "# ": "h1", "## ": "h2", "- ": "li" }[mark] ?? "p", text };
  });

const browser = await chromium.launch();
async function pdf(name, html) {
  const page = await browser.newPage();
  await page.setContent(`<style>body{font-family:"DejaVu Sans"}</style>${html}`);
  writeFileSync(new URL(name, OUT), await page.pdf({ format: "A4" }));
  await page.close();
}

async function docx(name, cv) {
  const children = lines(cv).map(
    ({ tag, text }) =>
      new Paragraph({
        text,
        ...(tag === "h1" ? { heading: HeadingLevel.TITLE } : {}),
        ...(tag === "h2" ? { heading: HeadingLevel.HEADING_1 } : {}),
        ...(tag === "li" ? { bullet: { level: 0 } } : {}),
      }),
  );
  writeFileSync(
    new URL(name, OUT),
    await Packer.toBuffer(new Document({ sections: [{ children }] })),
  );
}

const html = (cv) =>
  lines(cv)
    .map(({ tag, text }) => `<${tag}>${text}</${tag}>`)
    .join("");

await pdf("english.pdf", html(ENGLISH));
await pdf("macedonian.pdf", html(MACEDONIAN));
await docx("english.docx", ENGLISH);
await docx("macedonian.docx", MACEDONIAN);
await docx("academic.docx", ACADEMIC);
// A scan: a page with a picture and no text.
await pdf(
  "scan.pdf",
  `<svg width="400" height="500"><rect width="400" height="500" fill="#ccc"/></svg>`,
);
await browser.close();
