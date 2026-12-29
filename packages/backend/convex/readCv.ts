"use node";

/** Reads one uploaded CV: file to text, text to facts, and a check of those facts. */
import { ClaudeCvReader } from "@cv/ai-claude";
import { checkReading, CvError, fromCv } from "@cv/core";
import { sampleReading, ScriptedCvReader } from "@cv/core/fakes";
import { readCvFile } from "@cv/cv-import";
import type { Source } from "@cv/protocol";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";

const TASK = "CV import";

export const run = internalAction({
  args: { id: v.id("cvImports") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const job = await ctx.runQuery(internal.imports.toRead, { id });
    if (job === null) return null;
    try {
      const { story } = job;
      const text = story ?? (await fileText(job.file && (await ctx.storage.get(job.file))));
      const reader = job.scripted
        ? new ScriptedCvReader(sampleReading)
        : new ClaudeCvReader(claudeFor(ctx, TASK, "import"), story === undefined ? "cv" : "story");
      const ids = { next: () => crypto.randomUUID() };
      const proposal = checkReading(
        await reader.read(text),
        text,
        story === undefined ? fromCv(id) : fromStory,
        ids,
      );
      if (proposal.contact === null && proposal.entries.length === 0) {
        throw new CvError("CV_NOT_FOUND");
      }
      await ctx.runMutation(internal.imports.finish, { id, result: { kind: "ready", proposal } });
    } catch (error) {
      const code = reportFailure(TASK, error, "IMPORT_FAILED");
      await ctx.runMutation(internal.imports.finish, { id, result: { kind: "failed", code } });
    }
    return null;
  },
});

async function fileText(file: Blob | null | undefined): Promise<string> {
  if (!file) throw new CvError("IMPORT_FAILED");
  return readCvFile(new Uint8Array(await file.arrayBuffer()));
}

/** Their own words, so they count as an answer they gave. */
function fromStory(passage: string): Source {
  return { kind: "answer", question: "Your experience in your own words", answer: passage };
}
