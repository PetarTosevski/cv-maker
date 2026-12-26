import { ScriptedJobBoard } from "./fakes/index.ts";
import { describeJobBoardContract } from "./testing/index.ts";

describeJobBoardContract("scripted", () => new ScriptedJobBoard());
