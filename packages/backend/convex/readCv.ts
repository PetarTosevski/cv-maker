"use node";

/** Reads one uploaded CV: file to text, text to facts, and a check of those facts. */
import { createClaudeCvReader } from "@cv/ai-claude";
import { checkReading, CvError, isCvError, type CvReader } from "@cv/core";
import { sampleReading, ScriptedCvReader } from "@cv/core/fakes";
import { readCvFile } from "@cv/cv-import";
import type { ImportProposal } from "@cv/protocol";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";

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
      const reading = await readerFor(job.scripted).read(text);
      const ids = { next: () => crypto.randomUUID() };
      const proposal = checkReading(reading, text, id, ids);
      if (isEmpty(proposal)) throw new CvError("CV_NOT_FOUND");
      await ctx.runMutation(internal.imports.finish, { id, result: { kind: "ready", proposal } });
    } catch (error) {
      const code = isCvError(error) ? error.code : "IMPORT_FAILED";
      // Only the code and the kind of error: messages can repeat parts of the CV.
      console.error(`CV import failed: ${code} (${causeName(error)})`);
      await ctx.runMutation(internal.imports.finish, { id, result: { kind: "failed", code } });
    }
    return null;
  },
});

function readerFor(scripted: boolean): CvReader {
  if (scripted) return new ScriptedCvReader(sampleReading);
  const key = env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new CvError("AI_NOT_AVAILABLE");
  return createClaudeCvReader(key, ({ model, input, output }) =>
    console.log(`CV import used ${input} input and ${output} output tokens (${model})`),
  );
}

function isEmpty({ contact, entries }: ImportProposal): boolean {
  return contact === null && entries.length === 0;
}

function causeName(error: unknown): string {
  const cause = isCvError(error) ? error.cause : error;
  if (!(cause instanceof Error)) return typeof cause === "string" ? cause : "no cause";
  const status = "status" in cause ? ` ${String(cause.status)}` : "";
  return `${cause.constructor.name}${status}`;
}
