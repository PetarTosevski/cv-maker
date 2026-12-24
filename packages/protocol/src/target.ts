import { z } from "zod";

/** The language a CV is written in. Independent of the app's own language. */
export const CvLanguage = z.enum(["en", "mk"]);
export type CvLanguage = z.infer<typeof CvLanguage>;

/** Where the user is applying (ISO 3166-1 alpha-2). Sets CV conventions, never the language. */
export const TargetCountry = z.enum(["MK", "GB"]);
export type TargetCountry = z.infer<typeof TargetCountry>;
