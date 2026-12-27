/** Cuts a text around the first place a phrase appears, whatever its capitals. Null if it doesn't. */
export function splitPhrase(
  text: string,
  phrase: string | undefined,
): { before: string; match: string; after: string } | null {
  const wanted = phrase?.trim() ?? "";
  if (wanted === "") return null;
  const at = text.toLowerCase().indexOf(wanted.toLowerCase());
  if (at === -1) return null;
  const end = at + wanted.length;
  return { before: text.slice(0, at), match: text.slice(at, end), after: text.slice(end) };
}
