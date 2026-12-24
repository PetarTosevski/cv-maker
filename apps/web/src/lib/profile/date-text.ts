/** Dates as people write them (`03/2021`) and as the profile stores them (`2021-03`). */

/** Text that isn't a date comes back unchanged, for the schema to refuse. */
export function readDate(text: string): string {
  const match = /^(\d{1,2})\s*[./-]\s*(\d{4})\.?$/.exec(text.trim());
  if (!match?.[1] || !match[2]) return text.trim();
  return `${match[2]}-${match[1].padStart(2, "0")}`;
}

export function writeDate(date: string): string {
  const [year, month] = date.split("-");
  return month === undefined ? (year ?? "") : `${month}/${year}`;
}
