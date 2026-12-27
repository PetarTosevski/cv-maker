import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { useMutation } from "convex/react";
import { useSave } from "@/lib/use-save";
import type { WordedPart } from "@cv/core";

type Change = { kind: "own"; text: string } | { kind: "confirm" } | { kind: "original" };

/** Changes one text of a CV. */
export function useReword(cvId: Id<"tailoredCvs">, { part }: WordedPart, onDone: () => void) {
  const reword = useMutation(api.cvs.reword);
  const { busy, error, save } = useSave(onDone, { reuse: true });
  const change = (to: Change) => void save(() => reword({ id: cvId, part, change: to }));
  return { busy, error, change };
}
