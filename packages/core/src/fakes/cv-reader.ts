import type { CvReading } from "@cv/protocol";
import type { CvReader } from "../ports.ts";

/** Gives the same reading for every CV, without calling an AI. */
export class ScriptedCvReader implements CvReader {
  private readonly reading: CvReading;

  constructor(reading: CvReading) {
    this.reading = reading;
  }

  read(): Promise<CvReading> {
    return Promise.resolve(this.reading);
  }
}
