/** The numbers in a text, written one way: `2,000`, `2.000` and `2 000` are all `2000`. */
export function numbersIn(text: string): string[] {
  const found = text.match(/\d+(?:[.,\u00a0\u202f ]\d+)*/g) ?? [];
  return found.flatMap((raw) => {
    const thousands = /^\d{1,3}(?:[.,\u00a0\u202f ]\d{3})+$/;
    if (thousands.test(raw)) return [raw.replace(/\D/g, "")];
    // "2017 2019" is two numbers; "3,5" is one.
    return raw.split(/[\u00a0\u202f ]/).map((part) => part.replace(",", "."));
  });
}

/** Numbers in `text` that none of the sources contain. */
export function newNumbers(text: string, sources: string[]): string[] {
  const known = new Set(sources.flatMap(numbersIn));
  return numbersIn(text).filter((number) => !known.has(number));
}
