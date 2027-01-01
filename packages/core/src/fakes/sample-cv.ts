import type { CvReading } from "@cv/protocol";

/**
 * A right reading of the sample CV in `cv-import/fixtures/english.*`, plus one
 * invented achievement, to show that inventions are caught.
 */
export const INVENTED = "Increased sales by 40%";

export const sampleReading: CvReading = {
  contact: {
    fullName: "Elena Markova",
    headline: "",
    email: "elena.markova@example.com",
    phone: "+389 70 000 001",
    location: "Skopje, North Macedonia",
    link: "",
    link2: "",
  },
  about: [],
  jobs: [
    {
      title: "Marketing Specialist",
      employer: "Vardar Foods",
      client: "",
      location: "",
      start: "2021-03",
      end: "",
      current: true,
      context: [],
      tools: "",
      statements: [
        "Ran the company's social media and grew followers from 2,000 to 9,500",
        "Planned four product launches with the sales team",
        INVENTED,
      ],
    },
    {
      title: "Shop Assistant",
      employer: "Bukva Bookshop",
      client: "",
      location: "",
      start: "2017",
      end: "2019",
      current: false,
      context: [],
      tools: "",
      statements: ["Served customers and trained two new colleagues"],
    },
  ],
  education: [
    {
      qualification: "BSc in Economics",
      institution: "Ss. Cyril and Methodius University",
      location: "",
      start: "2013",
      end: "2017",
      current: false,
      statements: [],
    },
  ],
  projects: [],
  skills: ["Google Analytics", "Copywriting", "Canva"],
  languages: [
    { name: "Macedonian", level: "native", levelWords: "" },
    { name: "English", level: "C1", levelWords: "" },
  ],
  certifications: [],
  publications: [],
};

/** The text of that CV. */
export const sampleCvText = `Elena Markova
elena.markova@example.com | +389 70 000 001 | Skopje, North Macedonia
Work experience
Marketing Specialist, Vardar Foods
March 2021 - present
Ran the company's social media and grew follow-
ers from 2,000 to 9,500
Planned four product launches with the sales team
Shop Assistant, Bukva Bookshop
2017 - 2019
Served customers and trained two new colleagues
Education
BSc in Economics, Ss. Cyril and Methodius University
2013 - 2017
Skills
Google Analytics, Copywriting, Canva
Languages
Macedonian (native), English (C1)`;
