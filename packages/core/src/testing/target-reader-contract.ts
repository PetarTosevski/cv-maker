import { TargetReading } from "@cv/protocol";
import { describe, expect, it } from "vitest";
import { SequentialIds } from "../fakes/ports.ts";
import { samplePosting } from "../fakes/target-reader.ts";
import { checkTargetReading, type TargetReader } from "../index.ts";

/** What every TargetReader must do. Each implementation runs this against itself. */
export function describeTargetReaderContract(name: string, make: () => TargetReader): void {
  describe(`TargetReader contract: ${name}`, () => {
    it("finds what a posting asks for, and what is only a plus", async () => {
      const reading = TargetReading.parse(await make().fromPosting(samplePosting));
      const input = { kind: "posting", text: samplePosting } as const;
      const brief = checkTargetReading(reading, input, new SequentialIds());
      expect(brief).toMatchObject({
        title: "Digital Marketing Manager",
        employer: "Lipa Tea Company",
      });
      const said = brief.requirements.filter(({ basis }) => basis === "posting");
      expect(said.filter(({ importance }) => importance === "must").length).toBeGreaterThan(1);
      expect(said.filter(({ importance }) => importance === "nice").length).toBeGreaterThan(0);
    });
  });
}
