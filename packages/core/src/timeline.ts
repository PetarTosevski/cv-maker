/** Working life in whole months, for finding gaps. */
import type { Entry } from "@cv/protocol";

/** Months without work or study that a reader would ask about. */
export const WORRYING_GAP = 6;

export interface Period {
  /** Months since year 0; `end` is the first month after it. */
  start: number;
  end: number;
}

/** A year alone counts from January to December, the reading that sees fewest gaps. */
export function periodOf(details: Entry["details"], now: string): Period | null {
  if (!("start" in details) || details.start === undefined) return null;
  const start = month(details.start, 1);
  if (details.current) return { start, end: month(now, 1) + 1 };
  if (details.end === undefined) return null;
  return { start, end: Math.max(month(details.end, 12), start) + 1 };
}

export function month(date: string, withoutMonth: number): number {
  const [year = "0", number] = date.split("-");
  return Number(year) * 12 + (number === undefined ? withoutMonth : Number(number)) - 1;
}

/** The longest stretch of `period` that none of the others cover, from `from` on. */
export function longestUncovered(period: Period, others: Period[], from: number): number {
  let longest = 0;
  let current = 0;
  for (let at = Math.max(period.start, from); at < period.end; at++) {
    const covered = others.some(({ start, end }) => start <= at && at < end);
    current = covered ? 0 : current + 1;
    longest = Math.max(longest, current);
  }
  return longest;
}
