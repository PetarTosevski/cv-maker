import type { CvReading, TargetCountry, TargetReading } from "@cv/protocol";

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

/**
 * Works out what a position asks for. What it returns is not trusted:
 * `checkTargetReading` compares it with the posting. Implementations pass
 * `describeTargetReaderContract`.
 */
export interface TargetReader {
  fromPosting(posting: string): Promise<TargetReading>;
  /** With no posting, what employers in that country usually ask for. */
  fromTitle(title: string, country: TargetCountry): Promise<TargetReading>;
}
