import { z } from "zod";

/**
 * What the AI copied out of a CV, before anything is checked. Kept plain on
 * purpose: the API refuses schemas with many optional or either-or fields, so a
 * missing value is an empty string.
 */
const Period = {
  start: z.string().describe("YYYY-MM, or YYYY if there is no month, or empty"),
  end: z.string().describe("YYYY-MM, or YYYY if there is no month, or empty"),
  current: z.boolean().describe("true if the CV says it is still going on"),
};
const Lines = z.array(z.string()).describe("Each responsibility or achievement, word for word");
const Setting = {
  context: z
    .array(z.string())
    .describe("Each text that says who the employer or client is, or what the project is"),
  tools: z.string().describe("The tools listed for it, as written, without their heading"),
};

export const CvReading = z.object({
  contact: z.object({
    fullName: z.string(),
    headline: z.string().describe("Professional title under the name, if any"),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    link: z.string().describe("A personal website or profile link"),
    link2: z.string().describe("A second one, if there is one"),
  }),
  about: z
    .array(z.string())
    .describe("Each sentence of the paragraph where the person describes themselves"),
  jobs: z.array(
    z.object({
      title: z.string(),
      employer: z.string(),
      client: z
        .string()
        .describe("The client this part of the job was for, if the CV splits the job by client"),
      location: z.string(),
      ...Period,
      ...Setting,
      statements: Lines,
    }),
  ),
  education: z.array(
    z.object({
      qualification: z.string(),
      institution: z.string(),
      location: z.string(),
      ...Period,
      statements: Lines,
    }),
  ),
  projects: z.array(
    z.object({ name: z.string(), link: z.string(), ...Period, ...Setting, statements: Lines }),
  ),
  skills: z.array(z.string()).describe("One skill each"),
  languages: z.array(
    z.object({
      name: z.string(),
      level: z.string().describe("A1, A2, B1, B2, C1, C2 or native if the CV says so, or empty"),
      levelWords: z
        .string()
        .describe("If the CV describes the level in other words, those words exactly, or empty"),
    }),
  ),
  certifications: z.array(
    z.object({
      name: z.string(),
      issuer: z.string(),
      date: z.string().describe("YYYY-MM, or YYYY, or empty"),
    }),
  ),
  publications: z.array(
    z.object({
      name: z.string().describe("The title of the publication"),
      venue: z.string().describe("The journal, conference or publisher"),
      date: z.string().describe("YYYY-MM, or YYYY, or empty"),
      link: z.string(),
    }),
  ),
});
export type CvReading = z.infer<typeof CvReading>;
