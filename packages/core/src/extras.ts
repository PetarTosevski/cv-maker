/** Which personal details one CV shows. */
import type { ContactDraft, CvExtras, CvLanguage, TargetCountry } from "@cv/protocol";
import { COUNTRY_RULES } from "./country-rules.ts";

export const NO_EXTRAS: CvExtras = { photo: false, birthDate: false, privacyLine: false };

/** What the user switched on, as far as the country allows it. */
export function allowedExtras(extras: CvExtras, country: TargetCountry): CvExtras {
  const rules = COUNTRY_RULES[country];
  return {
    photo: extras.photo && rules.photo !== "never",
    birthDate: extras.birthDate && rules.birthDate !== "never",
    privacyLine: extras.privacyLine && rules.privacyLine !== undefined,
  };
}

const MONTHS: Record<CvLanguage, readonly string[]> = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  mk: [
    "јануари",
    "февруари",
    "март",
    "април",
    "мај",
    "јуни",
    "јули",
    "август",
    "септември",
    "октомври",
    "ноември",
    "декември",
  ],
};

/** With the month in words: 12/03 is March in one country and December in another. */
export function writeDay(day: NonNullable<ContactDraft["birthDate"]>, language: CvLanguage) {
  const [year = "", month = "", date = ""] = day.split("-");
  return `${Number(date)} ${MONTHS[language][Number(month) - 1] ?? ""} ${year}`;
}
