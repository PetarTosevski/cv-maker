"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";

export function MakeButton({ targetId, label }: { targetId: Id<"targets">; label: string }) {
  const tProblem = useTranslations("Problem");
  const make = useMutation(api.cvs.make);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => save(() => make({ targetId }))}
        className="mt-3 min-h-11 rounded bg-accent px-5 font-medium text-white disabled:opacity-70"
      >
        {label}
      </button>
      <ErrorMessage text={error && tProblem(error)} />
    </>
  );
}
