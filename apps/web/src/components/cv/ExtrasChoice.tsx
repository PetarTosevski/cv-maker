"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { COUNTRY_RULES } from "@cv/core";
import type { CvExtras, ProfileSnapshot, TargetCountry } from "@cv/protocol";
import { useMutation, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Link } from "@/i18n/navigation";
import { useSave } from "@/lib/use-save";

/** Photo, date of birth and the privacy line, as far as the country knows them. */
export function ExtrasChoice({
  cvId,
  country,
  extras,
  snapshot,
}: {
  cvId: Id<"tailoredCvs">;
  country: TargetCountry;
  extras: CvExtras;
  snapshot: ProfileSnapshot;
}) {
  const t = useTranslations("Extras");
  const tCountry = useTranslations("Country");
  const tProblem = useTranslations("Problem");
  const photo = useQuery(api.photo.get, {});
  const setExtras = useMutation(api.cvs.setExtras);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  // Shows the choice at once; a failed save puts it back.
  const [chosen, setChosen] = useState(extras);
  const rules = COUNTRY_RULES[country];

  async function choose(next: CvExtras) {
    setChosen(next);
    await save(() =>
      setExtras({ id: cvId, extras: next }).catch((cause: unknown) => {
        setChosen(chosen);
        throw cause;
      }),
    );
  }

  const choice = (
    name: keyof CvExtras,
    hint: string,
    missing: "addPhoto" | "addBirthDate" | null,
  ) => (
    <div key={name} className="mt-2">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={chosen[name] && missing === null}
          disabled={busy || missing !== null}
          aria-describedby={`${name}-hint`}
          onChange={(event) => {
            void choose({ ...chosen, [name]: event.target.checked });
          }}
          className="size-6 accent-pencil"
        />
        {t(name)}
      </label>
      <p id={`${name}-hint`} className="ml-9 max-w-prose text-sm text-ink-quiet">
        {hint}{" "}
        {missing !== null && (
          <Link href="/profile" className="text-pencil underline">
            {t(missing)}
          </Link>
        )}
      </p>
    </div>
  );

  return (
    <fieldset>
      <legend className="font-serif text-xl font-semibold">
        {t("title", { country: tCountry(country) })}
      </legend>
      {rules.photo === "never" && rules.birthDate === "never" && (
        <p className="mt-1 max-w-prose text-sm text-ink-quiet">{t("none")}</p>
      )}
      {rules.photo !== "never" && choice("photo", t(rules.photo), photo ? null : "addPhoto")}
      {rules.birthDate !== "never" &&
        choice(
          "birthDate",
          t(rules.birthDate),
          snapshot.contact?.birthDate ? null : "addBirthDate",
        )}
      {rules.privacyLine !== undefined &&
        choice("privacyLine", t(country === "PL" ? "privacyPL" : "privacyIT"), null)}
      <ErrorMessage text={error && tProblem(error)} />
    </fieldset>
  );
}
