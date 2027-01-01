/** The CV as a PDF: one column of real text, so hiring systems can read it. */
import type { CvDocument, CvSection } from "@cv/core";
import { contactLines } from "./contact-lines.ts";
import { Document, Font, Image, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";

const FAMILY = "Liberation Sans";

const styles = StyleSheet.create({
  page: { fontFamily: FAMILY, fontSize: 10.5, lineHeight: 1.35, padding: "16mm 18mm" },
  name: { fontSize: 20, fontWeight: 700, lineHeight: 1.2 },
  headline: { fontSize: 12.5 },
  contact: { marginTop: 3, color: "#444444" },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: 700,
    marginTop: 12,
    marginBottom: 4,
    paddingBottom: 2,
    borderBottom: "0.75pt solid #222222",
  },
  item: { marginBottom: 6 },
  part: { marginTop: 3 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  title: { fontWeight: 700, flexShrink: 1 },
  dates: { color: "#444444", flexShrink: 0 },
  bullet: { flexDirection: "row", marginTop: 1.5 },
  dot: { width: 11 },
  bulletText: { flex: 1 },
  top: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  topText: { flex: 1 },
  photo: { width: "30mm", height: "37.5mm", objectFit: "cover" },
  privacyLine: { marginTop: 16, fontSize: 8, color: "#444444" },
});

export interface PdfFonts {
  /** Where to load each file from: a web address or a path. */
  regular: string;
  bold: string;
}

export async function renderPdf(
  cv: CvDocument,
  { fonts, language, photo }: { fonts: PdfFonts; language: string; photo?: string | undefined },
): Promise<{ blob: Blob; pages: number }> {
  Font.register({
    family: FAMILY,
    fonts: [
      { src: fonts.regular, fontWeight: 400 },
      { src: fonts.bold, fontWeight: 700 },
    ],
  });
  // Words are never split: a hyphen in the middle breaks searching for them.
  Font.registerHyphenationCallback((word) => [word]);

  let pages = 1;
  const blob = await pdf(
    <Document
      title={cv.name === "" ? "CV" : `${cv.name} - CV`}
      author={cv.name}
      language={language}
    >
      <Page size="A4" style={styles.page}>
        <Text
          fixed
          render={({ totalPages }) => {
            pages = Math.max(pages, totalPages ?? 1);
            return "";
          }}
        />
        <View style={styles.top}>
          <View style={styles.topText}>
            {cv.name !== "" && <Text style={styles.name}>{cv.name}</Text>}
            {cv.headline !== "" && <Text style={styles.headline}>{cv.headline}</Text>}
            {contactLines(cv).map((line) => (
              <Text key={line} style={styles.contact}>
                {line}
              </Text>
            ))}
          </View>
          {photo !== undefined && <Image style={styles.photo} src={photo} />}
        </View>
        {cv.summary && (
          <View wrap={false}>
            <Text style={styles.sectionTitle}>{cv.summary.title}</Text>
            <Text>{cv.summary.text}</Text>
          </View>
        )}
        {cv.sections.map((section) => (
          <Section key={section.kind} section={section} />
        ))}
        {cv.privacyLine !== null && <Text style={styles.privacyLine}>{cv.privacyLine}</Text>}
      </Page>
    </Document>,
  ).toBlob();
  return { blob, pages };
}

/**
 * A title never stands alone at the bottom of a page: it is one block with the
 * start of what it is about, and a block that doesn't fit moves on whole.
 */
function Section({ section: { title, inline, items } }: { section: CvSection }) {
  const heading = <Text style={styles.sectionTitle}>{title}</Text>;
  if (inline) {
    return (
      <View wrap={false}>
        {heading}
        <Text>{items.map((item) => item.title).join(", ")}</Text>
      </View>
    );
  }
  if (items.length === 0) return heading;
  // Flat on the page: blocks inside other blocks are not always moved on whole.
  return items.flatMap((item, index) => {
    // The entry itself, then each client it was for: every one a block of its own.
    const blocks = [item, ...item.parts];
    return blocks.flatMap((block, at) => {
      const [first, ...rest] = block.statements;
      const isPart = at > 0;
      const isLast = at === blocks.length - 1;
      return [
        <View
          key={`${item.id}.${at}`}
          wrap={false}
          style={[isPart ? styles.part : {}, isLast && rest.length === 0 ? styles.item : {}]}
        >
          {index === 0 && !isPart && heading}
          <View style={styles.row}>
            <Text style={styles.title}>{block.title}</Text>
            {block.dates !== "" && <Text style={styles.dates}>{block.dates}</Text>}
          </View>
          {!isPart && item.place !== "" && <Text>{item.place}</Text>}
          {block.context !== "" && <Text>{block.context}</Text>}
          {first && <Bullet text={first.text} inBlock />}
        </View>,
        ...rest.map(({ id, text }, n) => (
          <Bullet key={id} text={text} last={isLast && n === rest.length - 1} />
        )),
      ];
    });
  });
}

/** Kept whole. Inside a block that is already kept whole, saying so again loses the line. */
function Bullet({
  text,
  inBlock = false,
  last = false,
}: {
  text: string;
  inBlock?: boolean;
  /** The last line of an entry leaves room before the next one. */
  last?: boolean;
}) {
  return (
    <View style={last ? [styles.bullet, styles.item] : styles.bullet} wrap={inBlock}>
      <Text style={styles.dot}>•</Text>
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}
