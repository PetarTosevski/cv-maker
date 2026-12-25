"use node";

/** Reads one uploaded CV: file to text, text to facts, and a check of those facts. */
import { ClaudeCvReader } from "@cv/ai-claude";
import { checkReading, CvError } from "@cv/core";
import { sampleReading, ScriptedCvReader } from "@cv/core/fakes";
import { readCvFile } from "@cv/cv-import";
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
      const file = await ctx.storage.get(job.file);
      if (file === null) throw new CvError("IMPORT_FAILED");
      const text = await readCvFile(new Uint8Array(await file.arrayBuffer()));
      const reader = job.scripted
        ? new ScriptedCvReader(sampleReading)
        : new ClaudeCvReader(claudeFor(TASK));
      const ids = { next: () => crypto.randomUUID() };
      const proposal = checkReading(await reader.read(text), text, id, ids);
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
