/** The cover letter as a PDF, with the same top as the CV so the two belong together. */
import type { CvDocument } from "@cv/core";
import { Document, Font, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import { contactLines } from "./contact-lines.ts";
import { paragraphsOf } from "./letter-text.ts";
import type { PdfFonts } from "./pdf.tsx";

const FAMILY = "Liberation Sans";

const styles = StyleSheet.create({
  page: { fontFamily: FAMILY, fontSize: 11, lineHeight: 1.45, padding: "22mm 24mm" },
  name: { fontSize: 20, fontWeight: 700, lineHeight: 1.2 },
  contact: { marginTop: 3, color: "#444444" },
  body: { marginTop: 22 },
  paragraph: { marginBottom: 10 },
});

export async function renderLetterPdf(
  sender: CvDocument,
  text: string,
  { fonts, language, title }: { fonts: PdfFonts; language: string; title: string },
): Promise<Blob> {
  Font.register({
    family: FAMILY,
    fonts: [
      { src: fonts.regular, fontWeight: 400 },
      { src: fonts.bold, fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  return pdf(
    <Document title={title} author={sender.name} language={language}>
      <Page size="A4" style={styles.page}>
        {sender.name !== "" && <Text style={styles.name}>{sender.name}</Text>}
        {contactLines(sender).map((line) => (
          <Text key={line} style={styles.contact}>
            {line}
          </Text>
        ))}
        <View style={styles.body}>
          {paragraphsOf(text).map((paragraph, index) => (
            <Text key={index} style={styles.paragraph}>
              {paragraph}
            </Text>
          ))}
        </View>
      </Page>
    </Document>,
  ).toBlob();
}
