import type { CvReading } from "@cv/protocol";

/**
 * What the core needs from outside, kept small. Hosts pass real
 * implementations in; tests pass the fakes from `@cv/core/fakes`.
 */

/** The current time as an ISO 8601 UTC string. */
export interface Clock {
  now(): string;
}

/** Fresh unique ids. */
export interface IdGenerator {
  next(): string;
}

/**
 * Copies the facts out of a CV's text. What it returns is not trusted:
 * `checkReading` compares it with the text. Implementations pass
 * `describeCvReaderContract`.
 */
export interface CvReader {
  read(text: string): Promise<CvReading>;
}
