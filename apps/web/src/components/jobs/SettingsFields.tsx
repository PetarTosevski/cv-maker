import { CvLanguage, TargetCountry } from "@cv/protocol";
import { useLocale, useTranslations } from "next-intl";
import { SelectField } from "@/components/SelectField";

/** Where the user is applying and the language of the CV: two separate choices. */
export function SettingsFields({
  country,
  cvLanguage,
}: {
  country: TargetCountry;
  cvLanguage: CvLanguage;
}) {
  const t = useTranslations("Jobs");
  const tCountry = useTranslations("Country");
  const tLanguage = useTranslations("Language");
  const locale = useLocale();
  const countries = TargetCountry.options.toSorted((a, b) =>
    tCountry(a).localeCompare(tCountry(b), locale),
  );
  return (
    <>
      <div className="flex flex-wrap gap-x-8">
        <SelectField label={t("country")} name="country" defaultValue={country}>
          {countries.map((code) => (
            <option key={code} value={code}>
              {tCountry(code)}
            </option>
          ))}
        </SelectField>
        <SelectField label={t("cvLanguage")} name="cvLanguage" defaultValue={cvLanguage}>
          {CvLanguage.options.map((code) => (
            <option key={code} value={code}>
              {tLanguage(code)}
            </option>
          ))}
        </SelectField>
      </div>
      <p className="mt-2 max-w-prose text-sm text-muted">{t("languageNote")}</p>
    </>
  );
}
