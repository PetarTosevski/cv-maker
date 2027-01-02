/**
 * Expected failures: one `as const` object per domain, code -> default message.
 * Tests and UI check the code, never the message. Add a domain with its feature.
 */
export const ClaimErrors = {
  CLAIM_WITHOUT_SOURCE: "A CV statement has nothing in the profile to support it.",
} as const satisfies Record<string, string>;

export const AuthErrors = {
  EMAIL_DIFFERENT: "That is not the email address of this account.",
  NOT_SIGNED_IN: "Sign in to continue.",
  EMAIL_INVALID: "That is not an email address.",
  CODE_RATE_LIMITED: "Too many codes were sent to this address. Try again in an hour.",
  CODE_WRONG: "That code did not work.",
  EMAIL_NOT_CONFIGURED: "Sign-in emails can't be sent right now.",
  EMAIL_NOT_SENT: "The sign-in email could not be sent.",
} as const satisfies Record<string, string>;

export const ProfileErrors = {
  PROFILE_INVALID: "Some of these details can't be saved.",
  ENTRY_NOT_FOUND: "That entry is no longer in your profile.",
  PHOTO_INVALID: "That picture can't be used.",
  PROFILE_FULL: "The profile has reached its limit of entries.",
} as const satisfies Record<string, string>;

export const ImportErrors = {
  FILE_TOO_LARGE: "The file is too large.",
  FILE_TYPE_UNSUPPORTED: "Only PDF and Word (.docx) files can be read.",
  FILE_UNREADABLE: "The file is damaged or protected with a password.",
  FILE_HAS_NO_TEXT: "The file has no text, as in a scan or a photo.",
  CV_TOO_LONG: "The file has more text than a CV.",
  CV_NOT_FOUND: "No CV was found in the file.",
  IMPORT_LIMIT: "Too many CVs were imported today.",
  IMPORT_FAILED: "Reading the CV failed.",
  IMPORT_NOT_FOUND: "That import is no longer waiting.",
  AI_NOT_AVAILABLE: "The AI service can't be used right now.",
} as const satisfies Record<string, string>;

export const TargetErrors = {
  TARGET_INVALID: "This position can't be saved.",
  TARGET_NOT_FOUND: "That position is no longer in the list.",
  TARGETS_FULL: "There are too many positions in the list.",
  TARGET_LIMIT: "Too many positions were read today.",
  TARGET_FAILED: "Reading the position failed.",
  NOT_A_JOB: "No job was found in the text.",
  LINK_INVALID: "That is not a link to a web page.",
  LINK_NOT_ALLOWED: "That site doesn't allow its pages to be read by a program.",
  LINK_NOT_READABLE: "No posting could be read from that page.",
  LINK_LIMIT: "Too many links were opened today.",
} as const satisfies Record<string, string>;

export const TailorErrors = {
  TAILOR_FAILED: "Making the CV failed.",
  TAILOR_LIMIT: "Too many CVs were made today.",
  TAILORED_NOT_FOUND: "That CV no longer exists.",
  PROFILE_EMPTY: "There is nothing in the profile to make a CV from.",
  TARGET_NOT_READY: "It is not known yet what this job asks for.",
} as const satisfies Record<string, string>;

export const LetterErrors = {
  LETTER_FAILED: "Writing the letter failed.",
  LETTER_LIMIT: "Too many letters were written today.",
  LETTER_INVALID: "This letter can't be saved.",
} as const satisfies Record<string, string>;

export const QuestionErrors = {
  QUESTIONS_FAILED: "Thinking of questions failed.",
  QUESTIONS_LIMIT: "Too many rounds of questions today.",
  QUESTION_NOT_FOUND: "That question was already answered.",
  NOTHING_TO_ASK: "There are no lines left to ask about.",
} as const satisfies Record<string, string>;

export const JobSearchErrors = {
  JOB_SEARCH_INVALID: "This search can't be done.",
  JOB_SEARCH_LIMIT: "Too many searches today.",
  JOB_SEARCH_BUSY: "The job search is busy.",
  JOB_SEARCH_USED_UP: "The free searches for this country are used up for now.",
  JOB_SEARCH_NOT_COVERED: "No job search service covers this country.",
  JOB_SEARCH_FAILED: "The job search didn't answer.",
} as const satisfies Record<string, string>;

const ALL = {
  ...ClaimErrors,
  ...AuthErrors,
  ...ProfileErrors,
  ...ImportErrors,
  ...TargetErrors,
  ...TailorErrors,
  ...LetterErrors,
  ...QuestionErrors,
  ...JobSearchErrors,
} as const;

export type CvErrorCode = keyof typeof ALL;

export function isCvErrorCode(code: string): code is CvErrorCode {
  return Object.hasOwn(ALL, code);
}

export class CvError extends Error {
  readonly code: CvErrorCode;

  constructor(code: CvErrorCode, options?: ErrorOptions) {
    super(ALL[code], options);
    this.name = "CvError";
    this.code = code;
  }
}

export function isCvError(error: unknown, code?: CvErrorCode): error is CvError {
  return error instanceof CvError && (code === undefined || error.code === code);
}
