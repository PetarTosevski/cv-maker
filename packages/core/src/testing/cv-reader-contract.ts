import { CvReading } from "@cv/protocol";
import { describe, expect, it } from "vitest";
import { sampleCvText } from "../fakes/sample-cv.ts";
import { checkReading, fromCv, type CvReader } from "../index.ts";
import { SequentialIds } from "../fakes/ports.ts";

/** What every CvReader must do. Each implementation runs this against itself. */
export function describeCvReaderContract(name: string, make: () => CvReader): void {
  describe(`CvReader contract: ${name}`, () => {
    it("copies the jobs, education and languages of a CV", async () => {
      const reading = CvReading.parse(await make().read(sampleCvText));
      const { contact, entries } = checkReading(
        reading,
        sampleCvText,
        fromCv("doc"),
        new SequentialIds(),
      );
      expect(contact?.details.fullName).toBe("Elena Markova");
      const found = entries.map(({ details }) =>
        details.kind === "job"
          ? details.employer
          : details.kind === "education"
            ? details.institution
            : details.kind === "about"
              ? undefined
              : details.name,
      );
      expect(found).toEqual(
        expect.arrayContaining([
          "Vardar Foods",
          "Bukva Bookshop",
          "Ss. Cyril and Methodius University",
          "Canva",
          "Macedonian",
        ]),
      );
    });
  });
}
