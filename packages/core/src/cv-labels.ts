/** The fixed words of a CV, in the language of the CV and not of the app. */
import type { CvLanguage, EntryKind } from "@cv/protocol";

export interface CvLabels {
  summary: string;
  /** `about` has no section: the summary speaks for it. */
  sections: Record<Exclude<EntryKind, "about">, string>;
  present: string;
  native: string;
  contact: { email: string; phone: string; location: string; link: string; birthDate: string };
}

export const CV_LABELS: Record<CvLanguage, CvLabels> = {
  en: {
    summary: "Profile",
    sections: {
      job: "Work experience",
      education: "Education",
      project: "Projects",
      certification: "Certificates",
      publication: "Publications",
      skill: "Skills",
      language: "Languages",
    },
    present: "present",
    native: "native",
    contact: {
      email: "Email",
      phone: "Phone",
      location: "Location",
      link: "Website",
      birthDate: "Date of birth",
    },
  },
  mk: {
    summary: "Профил",
    sections: {
      job: "Работно искуство",
      education: "Образование",
      project: "Проекти",
      certification: "Сертификати",
      publication: "Публикации",
      skill: "Вештини",
      language: "Јазици",
    },
    present: "денес",
    native: "мајчин јазик",
    contact: {
      email: "Е-пошта",
      phone: "Телефон",
      location: "Место",
      link: "Веб-страница",
      birthDate: "Датум на раѓање",
    },
  },
};
