/** What a CV is expected to look like in each country. To add a country, add its row. */
import type { TargetCountry } from "@cv/protocol";

export interface CountryRules {
  /** The most pages for someone with this many years of work behind them. */
  maxPages(yearsOfWork: number): number;
  /** Personal details the user may add. All start switched off. */
  optional: readonly ("photo" | "birthDate")[];
  /** Where the rules come from, and when they were last read. */
  sources: readonly string[];
  checked: string;
}

const LONG_CAREER = 10;

export const COUNTRY_RULES: Record<TargetCountry, CountryRules> = {
  GB: {
    maxPages: () => 2,
    // Date of birth, marital status and nationality should not be there at all.
    optional: [],
    sources: [
      "https://nationalcareers.service.gov.uk/careers-advice/cv-sections",
      "https://www.prospects.ac.uk/careers-advice/cvs-and-cover-letters/how-to-write-a-cv",
    ],
    checked: "2026-12-25",
  },
  MK: {
    maxPages: (years) => (years >= LONG_CAREER ? 2 : 1),
    // No source says anything about photos; the owner chose to offer it.
    optional: ["photo", "birthDate"],
    sources: [
      "https://pari.com.mk/kako-da-napisete-dobro-cv-za-rabota/",
      "https://apliciraj.mk/kako-da-napishete-cv/",
      "https://av.gov.mk/makedonski-ns_article-rabotna-biografija-cv.nspx",
    ],
    checked: "2026-12-25",
  },
};
