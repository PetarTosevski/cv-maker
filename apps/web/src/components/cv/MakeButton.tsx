"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";

export function MakeButton({ targetId, label }: { targetId: Id<"targets">; label: string }) {
  const tProblem = useTranslations("Problem");
  const make = useMutation(api.cvs.make);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  return (
    <>
      <Button
        look="primary"
        disabled={busy}
        onClick={() => save(() => make({ targetId }))}
        className="mt-3"
      >
        {label}
      </Button>
      <ErrorMessage text={error && tProblem(error)} />
    </>
  );
}
