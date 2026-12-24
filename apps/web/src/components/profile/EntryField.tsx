import { LanguageLevel, type FieldProblem } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { TextField } from "@/components/TextField";
import { writeDate } from "@/lib/profile/date-text";
import type { FieldSpec } from "@/lib/profile/entry-fields";

/** One field of an entry form, by its type. */
export function EntryField({
  spec,
  value,
  problem,
  autoFocus,
}: {
  spec: FieldSpec;
  value: unknown;
  problem: FieldProblem | undefined;
  autoFocus: boolean;
}) {
  const t = useTranslations("Field");
  const tProblem = useTranslations("Problem");
  const id = useId();
  const text = typeof value === "string" ? value : "";

  switch (spec.type) {
    case "text":
    case "date":
      return (
        <TextField
          label={spec.required ? t(spec.name) : `${t(spec.name)} (${t("optional")})`}
          hint={spec.type === "date" ? t("dateHint") : undefined}
          problem={problem && tProblem(problem)}
          name={spec.name}
          defaultValue={spec.type === "date" && text !== "" ? writeDate(text) : text}
          required={spec.required}
          autoFocus={autoFocus}
        />
      );
    case "current":
      return (
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name={spec.name}
            defaultChecked={value === true}
            className="size-5"
          />
          {t(spec.name)}
        </label>
      );
    case "level":
      return (
        <div className="mt-5">
          <label htmlFor={id} className="block font-medium">
            {t(spec.name)}
          </label>
          <select
            id={id}
            name={spec.name}
            defaultValue={text}
            className="mt-2 min-h-11 rounded border border-field bg-white px-3"
          >
            <option value="">{t("noLevel")}</option>
            {LanguageLevel.options.map((level) => (
              <option key={level} value={level}>
                {level === "native" ? t("native") : level}
              </option>
            ))}
          </select>
        </div>
      );
  }
}
