"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type ChangeEvent } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import { shrinkPhoto } from "@/lib/photo/shrink-photo";
import { usePhotoUrl } from "@/lib/photo/use-photo";
import { useSave } from "@/lib/use-save";

/** The photo for countries where a CV may have one. */
export function PhotoField() {
  const t = useTranslations("Photo");
  const tProblem = useTranslations("Problem");
  const savePhoto = useMutation(api.photo.save);
  const removePhoto = useMutation(api.photo.remove);
  const url = usePhotoUrl();
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [unreadable, setUnreadable] = useState(false);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const jpeg = await shrinkPhoto(file).catch(() => null);
    input.value = "";
    setUnreadable(jpeg === null);
    if (jpeg !== null) await save(() => savePhoto({ jpeg }));
  }

  return (
    <div className="mt-4 flex gap-5">
      {url !== null && (
        // Made in the browser from the user's own data: nothing for Next.js to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={t("alt")} className="h-30 w-24 rounded object-cover" />
      )}
      <div>
        <h3 className="font-medium">{t("title")}</h3>
        <p className="max-w-prose text-sm text-muted">{t("intro")}</p>
        <div className="flex flex-wrap items-center gap-x-5">
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded text-accent underline-offset-4 outline-accent hover:underline has-focus-visible:outline-2 has-disabled:opacity-70">
            {t(url === null ? "choose" : "change")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={choose}
            />
          </label>
          {url !== null && (
            <TextButton disabled={busy} onClick={() => save(() => removePhoto({}))}>
              {t("remove")}
            </TextButton>
          )}
        </div>
        <ErrorMessage text={unreadable ? tProblem("PHOTO_INVALID") : error && tProblem(error)} />
      </div>
    </div>
  );
}
