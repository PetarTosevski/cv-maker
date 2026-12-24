/** A kind of file a CV can come in. To support another one, add it to FORMATS. */
export interface CvFormat {
  /** Whether the content, not the name, shows it is this kind. */
  matches(bytes: Uint8Array): boolean;
  /** The text. Throws anything if the file can't be opened. */
  text(bytes: Uint8Array): Promise<string>;
}

export function startsWith(bytes: Uint8Array, signature: string): boolean {
  return [...signature].every((letter, i) => bytes[i] === letter.charCodeAt(0));
}
