import type { Clock, IdGenerator } from "../ports.ts";

/** A clock that only moves when told to. */
export class ManualClock implements Clock {
  private time: number;

  constructor(start = "2026-01-01T00:00:00.000Z") {
    this.time = Date.parse(start);
  }

  now(): string {
    return new Date(this.time).toISOString();
  }

  advance(ms: number): void {
    this.time += ms;
  }
}

/** Ids in a predictable order: id-1, id-2, ... */
export class SequentialIds implements IdGenerator {
  private count = 0;

  next(): string {
    this.count += 1;
    return `id-${this.count}`;
  }
}
