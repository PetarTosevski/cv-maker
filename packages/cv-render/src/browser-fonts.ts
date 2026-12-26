import type { PdfFonts } from "./pdf.tsx";

/** The font files as addresses the web app serves. */
export const browserFonts: PdfFonts = {
  regular: new URL("../fonts/LiberationSans-Regular.ttf", import.meta.url).href,
  bold: new URL("../fonts/LiberationSans-Bold.ttf", import.meta.url).href,
};
