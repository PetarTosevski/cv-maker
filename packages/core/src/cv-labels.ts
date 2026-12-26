/** The fixed words of a CV, in the language of the CV and not of the app. */
import type { CvLanguage, EntryKind } from "@cv/protocol";

export interface CvLabels {
  summary: string;
  sections: Record<EntryKind, string>;
  present: string;
  native: string;
}

export const CV_LABELS: Record<CvLanguage, CvLabels> = {
  en: {
    summary: "Profile",
    sections: {
      job: "Work experience",
      education: "Education",
      project: "Projects",
      certification: "Certificates",
      skill: "Skills",
      language: "Languages",
    },
    present: "present",
    native: "native",
  },
  mk: {
    summary: "Профил",
    sections: {
      job: "Работно искуство",
      education: "Образование",
      project: "Проекти",
      certification: "Сертификати",
      skill: "Вештини",
      language: "Јазици",
    },
    present: "денес",
    native: "мајчин јазик",
  },
};
