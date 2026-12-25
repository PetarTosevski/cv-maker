import { samplePostingReading } from "@cv/core/fakes";
import { describeTargetReaderContract } from "@cv/core/testing";
import { ClaudeTargetReader } from "./claude-target-reader.ts";
import { stubClaude } from "./stub-claude.ts";

describeTargetReaderContract(
  "Claude",
  () => new ClaudeTargetReader(stubClaude({ text: JSON.stringify(samplePostingReading) }).claude),
);
