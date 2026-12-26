/**
 * What a CV is expected to look like in each country. To add a country, add its
 * code to `TargetCountry` and its row here. Every row says where it comes from;
 * where official sources disagree, the newer or more cautious one is followed.
 */
import type { TargetCountry } from "@cv/protocol";

/**
 * How usual a personal detail is. The app offers all but `never`, always
 * switched off at first, and says which of these applies.
 */
export type Custom = "expected" | "welcome" | "optional" | "discouraged" | "never";

export interface CountryRules {
  /** The most pages for someone with this many years of work behind them. */
  maxPages: (yearsOfWork: number) => number;
  photo: Custom;
  birthDate: Custom;
  /** A line about personal data that some employers there look for, word for word. */
  privacyLine?: string;
  /** Official or university pages. */
  sources: readonly string[];
  /** When they were last read. */
  checked: string;
}

const checked = "2026-12-26";
const two = () => 2;
/** One page, or two after about ten years of work. */
const oneThenTwo = (years: number) => (years >= 10 ? 2 : 1);

const EURES = "https://eures.europa.eu/living-and-working/living-and-working-conditions";

export const COUNTRY_RULES: Record<TargetCountry, CountryRules> = {
  AT: {
    maxPages: two,
    photo: "expected",
    birthDate: "optional",
    sources: [
      "https://www.ams.at/arbeitsuchende/richtig-bewerben/ansprechender-lebenslauf",
      "https://www.ams.at/arbeitsuchende/topicliste/tabellarischer-lebenslauf",
    ],
    checked,
  },
  BE: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://www.vdab.be/jobs/solliciteren/cv/tips-en-voorbeelden",
      "https://www.leforem.be/documents/citoyens/Actions-cles-recherche-emploi.pdf",
    ],
    checked,
  },
  // The national page allows three pages, the cantons ask for two.
  CH: {
    maxPages: two,
    photo: "expected",
    birthDate: "expected",
    sources: [
      "https://www.arbeit.swiss/de/stellensuchende/bewerbungstipps",
      "https://www.vd.ch/fileadmin/user_upload/themes/formation/orientation/fichiers_pdf/publications/guide_postulation_adultes_WEB.pdf",
    ],
    checked,
  },
  // The labour office advises leaving out age.
  CZ: {
    maxPages: two,
    photo: "welcome",
    birthDate: "discouraged",
    sources: [
      "https://www.mpsv.gov.cz/up-cz/profesni-zivotopis-a-motivacni-dopis",
      `${EURES}/living-and-working-conditions-czechia_en`,
    ],
    checked,
  },
  // The employment agency's own pages disagree on the birth date.
  DE: {
    maxPages: two,
    photo: "expected",
    birthDate: "optional",
    sources: [
      "https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/newsletter-iss/01-2026/bewerbung",
      "https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass-arbeitsstellen_ba091697.pdf",
    ],
    checked,
  },
  DK: {
    maxPages: two,
    photo: "welcome",
    birthDate: "optional",
    sources: [
      "https://www.workindenmark.dk/job-search-in-denmark/our-best-job-search-tips",
      "https://www.ase.dk/faa-svar/jobsoegning/cv/billede",
    ],
    checked,
  },
  ES: {
    maxPages: oneThenTwo,
    photo: "welcome",
    birthDate: "optional",
    sources: [
      "https://www.sepe.es/SiteSepe/contenidos/personas/encontrar_empleo/encontrar_empleo_europa/pdf/2025/CV-y-CARTAS-de-PRESENTACION/2025_CV_Carta_Espa-a.pdf",
    ],
    checked,
  },
  FI: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://tyomarkkinatori.fi/henkiloasiakkaat/tietoa-tyoelamasta/tyonhaku/vinkkeja-tyonhakuun",
      `${EURES}/living-and-working-conditions-finland_fi`,
    ],
    checked,
  },
  FR: {
    maxPages: oneThenTwo,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://www.francetravail.fr/candidat/vos-recherches/preparer-votre-candidature/cv-lettre-de-motivation-e-mail/cv-sur-2-pages--une-bonne-idee.html",
      "https://www.service-public.gouv.fr/particuliers/vosdroits/F33336",
    ],
    checked,
  },
  GB: {
    maxPages: two,
    photo: "never",
    birthDate: "never",
    sources: [
      "https://nationalcareers.service.gov.uk/careers-advice/cv-sections",
      "https://www.prospects.ac.uk/careers-advice/cvs-and-cover-letters/how-to-write-a-cv",
    ],
    checked: "2026-12-25",
  },
  // Athens University (2025) advises against both; older EURES advice was milder.
  GR: {
    maxPages: two,
    photo: "discouraged",
    birthDate: "never",
    sources: [
      "https://www.dypa.gov.gr/storage/a1/biografiko-shmioma.pdf",
      "https://career.uoa.gr/wp-content/uploads/2025/12/CV_Guide_2025_PRINT_5mmBleeds.pdf",
    ],
    checked,
  },
  HR: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    sources: ["https://razvojkarijere.hzz.hr/molba-za-posao-i-zivotopis/"],
    checked,
  },
  IE: {
    maxPages: two,
    photo: "never",
    birthDate: "never",
    sources: [
      "https://www.dcu.ie/sites/default/files/inline-files/how-do-i-build-a-strong-cv_0.pdf",
      "https://www.ul.ie/media/23923/download",
    ],
    checked,
  },
  IS: {
    maxPages: two,
    photo: "welcome",
    birthDate: "optional",
    sources: [
      "https://island.is/ferilskra-og-kynningarbref",
      "https://www.vr.is/en/employment-terms/in-the-work-market/for-job-seekers/",
    ],
    checked,
  },
  // The law no longer asks for the line (art. 111-bis), but job centres still do.
  IT: {
    maxPages: two,
    photo: "optional",
    birthDate: "expected",
    privacyLine:
      "Autorizzo il trattamento dei miei dati personali nei limiti e per le finalità stabilite dal GDPR 679/2016",
    sources: [
      "https://www.agenzialavoro.emr.it/cittadini/strumenti-ricerca-lavoro/strumenti-utili-ricerca-lavoro/dispensa-curriculum-vitae.pdf/@@download/file/Dispensa%20Curriculum%20Vitae.pdf",
      "https://www.lavoro.provincia.lecco.it/export/sites/default/.galleries/documenti/Modulistica/CPI/indicazioni-CV_def.pdf",
    ],
    checked,
  },
  // No source says anything about photos; the owner chose to offer it.
  MK: {
    maxPages: oneThenTwo,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://pari.com.mk/kako-da-napisete-dobro-cv-za-rabota/",
      "https://apliciraj.mk/kako-da-napishete-cv/",
      "https://av.gov.mk/makedonski-ns_article-rabotna-biografija-cv.nspx",
    ],
    checked: "2026-12-25",
  },
  NL: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://www.werk.nl/nl/solliciteren/cv-maken",
      "https://students.uu.nl/sites/default/files/tips_indeling_cv.pdf",
    ],
    checked,
  },
  NO: {
    maxPages: two,
    photo: "optional",
    birthDate: "expected",
    sources: [
      "https://www.ntnu.no/karriere/skrive-cv",
      "https://utdanning.no/utdanningsvalg_artikkel_slik_skriver_du_cv",
    ],
    checked,
  },
  // The data protection authority says the line isn't needed; employment services say to add it.
  PL: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    privacyLine:
      "Wyrażam zgodę na przetwarzanie danych osobowych zawartych w niniejszym dokumencie do realizacji procesu rekrutacji zgodnie z ustawą z dnia 10 maja 2018 r. o ochronie danych osobowych (Dz. U. z 2018 r., poz. 1000 z późn. zm.) oraz zgodnie z Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. w sprawie ochrony osób fizycznych w związku z przetwarzaniem danych osobowych i w sprawie swobodnego przepływu takich danych oraz uchylenia dyrektywy 95/46/WE (RODO)",
    sources: [
      `${EURES}/living-and-working-conditions-poland_pl`,
      "https://zielonalinia.gov.pl/cv-w-pigulce-prosta-recepta-na-zatrudnienie-735/",
    ],
    checked,
  },
  PT: {
    maxPages: two,
    photo: "welcome",
    birthDate: "optional",
    sources: [
      "https://eures.europa.eu/living-and-working/living-and-working-conditions-europe/living-and-working-conditions-portugal_en",
      "https://ciencias.ulisboa.pt/sites/default/files/fcul/emprego/Curriculum%20Vitae.pdf",
    ],
    checked,
  },
  RS: {
    maxPages: (years) => (years < 2 ? 1 : 2),
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://nsz.gov.rs/live/trazite-posao/dok-trazite-posao/saveti/_ta_je_radna_biografija__cv_.cid214",
    ],
    checked,
  },
  // The employment service lists the birth date, Karolinska advises against it.
  SE: {
    maxPages: two,
    photo: "optional",
    birthDate: "optional",
    sources: [
      "https://arbetsformedlingen.se/for-arbetssokande/cv-ansokan-och-intervju/skriva-cv",
      `${EURES}/living-and-working-conditions-sweden_sv`,
    ],
    checked,
  },
};
