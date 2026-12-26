/** Short names for long ids in one question: E1, E2, S1, ... */
export class Refs {
  private readonly toRef = new Map<string, string>();
  private readonly toId = new Map<string, string>();
  private readonly counts = new Map<string, number>();

  ref(letter: string, id: string): string {
    const known = this.toRef.get(id);
    if (known !== undefined) return known;
    const count = (this.counts.get(letter) ?? 0) + 1;
    this.counts.set(letter, count);
    const ref = `${letter}${count}`;
    this.toRef.set(id, ref);
    this.toId.set(ref, id);
    return ref;
  }

  /** Undefined for a name that was never given out. */
  id(ref: string): string | undefined {
    return this.toId.get(ref.trim());
  }
}
