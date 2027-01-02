"use client";

import { MAX_PLACES, TargetCountry } from "@cv/protocol";
import { useLocale, useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { SelectField } from "@/components/SelectField";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { readSearch, type Search } from "@/lib/find/read-search";

export function SearchForm({ onSearch }: { onSearch: (search: Search) => void }) {
  const t = useTranslations("Find");
  const tCountry = useTranslations("Country");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const [empty, setEmpty] = useState(false);
  // Only keys: what is typed stays in the fields.
  const [rows, setRows] = useState([0]);
  const countries = TargetCountry.options.toSorted((a, b) =>
    tCountry(a).localeCompare(tCountry(b), locale),
  );

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const search = readSearch(new FormData(form));
    setEmpty(search === null);
    if (search !== null) onSearch(search);
    else (form.elements.namedItem("what") as HTMLElement).focus();
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={t("title")}
      className="border border-rule-soft bg-paper p-4 pt-0 sm:p-6 sm:pt-1"
    >
      <div className="max-w-md">
        <TextField
          label={t("what")}
          problem={empty ? tProblem("REQUIRED") : undefined}
          name="what"
          maxLength={200}
          required
        />
      </div>
      {rows.map((row, index) => (
        <fieldset key={row} className="mt-4">
          <legend className="sr-only">{t("place", { number: index + 1 })}</legend>
          <div className="flex flex-wrap items-end gap-x-6">
            <SelectField
              label={t("country")}
              name="country"
              defaultValue={locale === "mk" ? "MK" : "GB"}
            >
              {countries.map((code) => (
                <option key={code} value={code}>
                  {tCountry(code)}
                </option>
              ))}
            </SelectField>
            <div className="min-w-48 flex-1 sm:max-w-xs">
              <TextField label={t("where")} name="where" maxLength={100} autoComplete="off" />
            </div>
            {rows.length > 1 && (
              <Button onClick={() => setRows((now) => now.filter((other) => other !== row))}>
                {t("removePlace", { number: index + 1 })}
              </Button>
            )}
          </div>
        </fieldset>
      ))}
      {rows.length < MAX_PLACES && (
        <div className="mt-4">
          <Button onClick={() => setRows((now) => [...now, Math.max(...now) + 1])}>
            {t("addPlace")}
          </Button>
        </div>
      )}
      <SubmitButton busy={false}>{t("search")}</SubmitButton>
    </form>
  );
}
