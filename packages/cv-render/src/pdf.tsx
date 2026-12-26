/** The CV as a PDF: one column of real text, so hiring systems can read it. */
import type { CvDocument, CvSection } from "@cv/core";
import { Document, Font, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";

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
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  title: { fontWeight: 700, flexShrink: 1 },
  dates: { color: "#444444", flexShrink: 0 },
  bullet: { flexDirection: "row", marginTop: 1.5 },
  dot: { width: 11 },
  bulletText: { flex: 1 },
});

export interface PdfFonts {
  /** Where to load each file from: a web address or a path. */
  regular: string;
  bold: string;
}

export async function renderPdf(
  cv: CvDocument,
  { fonts, language }: { fonts: PdfFonts; language: string },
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
        {cv.name !== "" && <Text style={styles.name}>{cv.name}</Text>}
        {cv.headline !== "" && <Text style={styles.headline}>{cv.headline}</Text>}
        {cv.contact.length > 0 && <Text style={styles.contact}>{cv.contact.join(" | ")}</Text>}
        {cv.summary && (
          <View>
            <Text style={styles.sectionTitle}>{cv.summary.title}</Text>
            <Text>{cv.summary.text}</Text>
          </View>
        )}
        {cv.sections.map((section) => (
          <Section key={section.kind} section={section} />
        ))}
      </Page>
    </Document>,
  ).toBlob();
  return { blob, pages };
}

function Section({ section: { title, inline, items } }: { section: CvSection }) {
  return (
    <View>
      {/* A title alone at the bottom of a page moves to the next one. */}
      <Text style={styles.sectionTitle} minPresenceAhead={40}>
        {title}
      </Text>
      {inline ? (
        <Text>{items.map((item) => item.title).join(", ")}</Text>
      ) : (
        items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View wrap={false} minPresenceAhead={20}>
              <View style={styles.row}>
                <Text style={styles.title}>{item.title}</Text>
                {item.dates !== "" && <Text style={styles.dates}>{item.dates}</Text>}
              </View>
              {item.place !== "" && <Text>{item.place}</Text>}
            </View>
            {item.statements.map(({ id, text }) => (
              <View key={id} style={styles.bullet} wrap={false}>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.bulletText}>{text}</Text>
              </View>
            ))}
          </View>
        ))
      )}
    </View>
  );
}
