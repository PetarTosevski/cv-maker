import type { TableNames } from "../_generated/dataModel";

/**
 * Every table with something of a user's in it. Deleting an account empties
 * all of them; a test fails when a table with an owner is missing here.
 */
export const OWNED_TABLES = [
  "profileEntries",
  "profileContacts",
  "profilePhotos",
  "profileQuestions",
  "lineInterviews",
  "cvImports",
  "targets",
  "tailoredCvs",
] as const satisfies readonly TableNames[];
