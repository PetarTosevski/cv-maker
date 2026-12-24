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
