import { JobSearch, TargetCountry, type SearchPlace } from "@cv/protocol";

export interface Search {
  what: string;
  places: SearchPlace[];
}

/** The search as typed, or null when there is no position. The same place twice counts once. */
export function readSearch(form: FormData): Search | null {
  const text = (value: FormDataEntryValue | undefined) =>
    typeof value === "string" ? value.trim() : "";
  const cities = form.getAll("where");
  const places = new Map<string, SearchPlace>();
  for (const [index, country] of form.getAll("country").entries()) {
    const where = text(cities[index]).slice(0, 100);
    const place = { country: TargetCountry.parse(country), ...(where !== "" && { where }) };
    places.set(`${place.country}|${where.toLowerCase()}`, place);
  }
  const what = JobSearch.shape.what.safeParse(text(form.get("what") ?? undefined));
  return what.success ? { what: what.data, places: [...places.values()] } : null;
}
