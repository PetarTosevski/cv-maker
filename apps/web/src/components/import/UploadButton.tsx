"use client";

import { api } from "@cv/backend/api";
import { useAction } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type ChangeEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { uploadErrorKey, type ImportErrorKey } from "@/lib/import/import-error";

const MAX_BYTES = 4 * 1024 * 1024;

/** Uploads a CV as soon as one is chosen. */
export function UploadButton({ label }: { label: string }) {
  const t = useTranslations("Import");
  const tError = useTranslations("ImportError");
  const upload = useAction(api.imports.upload);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ImportErrorKey | null>(null);

  async function send(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("FILE_TOO_LARGE");
      input.value = "";
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await upload({ requestId: crypto.randomUUID(), file: await file.arrayBuffer() });
    } catch (cause) {
      setError(uploadErrorKey(cause));
    }
    // So the same file can be chosen again.
    input.value = "";
    setBusy(false);
  }

  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded bg-accent px-5 font-medium text-white outline-offset-3 outline-accent has-focus-visible:outline-2 has-disabled:opacity-70">
        {busy ? t("uploading") : label}
        <input
          type="file"
          accept=".pdf,.docx"
          className="sr-only"
          disabled={busy}
          onChange={send}
        />
      </label>
      <ErrorMessage text={error && tError(error)} />
    </div>
  );
}
