/**
 * Expected failures: one `as const` object per domain, code -> default message.
 * Tests and UI check the code, never the message. Add a domain with its feature.
 */
export const ClaimErrors = {
  CLAIM_WITHOUT_SOURCE: "A CV statement has nothing in the profile to support it.",
} as const satisfies Record<string, string>;

const ALL = { ...ClaimErrors } as const;

export type CvErrorCode = keyof typeof ALL;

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
