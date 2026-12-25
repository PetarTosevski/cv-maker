import { sampleReading } from "@cv/core/fakes";
import { describeCvReaderContract } from "@cv/core/testing";
import { ClaudeCvReader } from "./claude-cv-reader.ts";
import { stubClaude } from "./stub-claude.ts";

describeCvReaderContract(
  "Claude",
  () => new ClaudeCvReader(stubClaude({ text: JSON.stringify(sampleReading) }).claude),
);
