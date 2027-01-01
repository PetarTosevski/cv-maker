/**
 * Whether a person's name written in another alphabet is still that name: as
 * many words, each starting with the same sound. Strict on purpose. A name that
 * fails is printed as its owner wrote it, which is never wrong.
 */
export function isSameName(own: string, written: string): boolean {
  const a = initials(own);
  const b = initials(written);
  return a.length > 0 && a.length === b.length && a.every((letter, at) => letter === b[at]);
}

/** Macedonian letters, and the Latin ones that are written for the same sound. */
const SOUND: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  ѓ: "g",
  е: "e",
  ж: "z",
  з: "z",
  ѕ: "d",
  и: "i",
  ј: "j",
  к: "k",
  л: "l",
  љ: "l",
  м: "m",
  н: "n",
  њ: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  ќ: "k",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "c",
  џ: "d",
  ш: "s",
  y: "j",
  w: "v",
  q: "k",
};

function initials(name: string): string[] {
  return name
    .split(/[\s-]+/)
    .filter((word) => /\p{L}/u.test(word))
    .map((word) => {
      // Š counts as s and Ǵ as g: the mark is what a keyboard often leaves out.
      const [first = ""] = word.toLowerCase().replace(/^[^\p{L}]+/u, "");
      const bare = first.normalize("NFD").replace(/\p{M}/gu, "");
      return SOUND[first] ?? SOUND[bare] ?? bare;
    });
}
