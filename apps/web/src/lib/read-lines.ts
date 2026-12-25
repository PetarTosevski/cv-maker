/** The lines typed into a field, one item each. People paste lists with their bullets. */
export function readLines(form: FormData, name: string): string[] {
  const value = form.get(name);
  if (typeof value !== "string") return [];
  return value
    .split("\n")
    .map((text) => text.replace(/^\s*[•*–-]\s+/, "").trim())
    .filter(Boolean);
}
