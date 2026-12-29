/** What the app has the AI do. Each is counted apart. */
export const AI_TASKS = ["import", "target", "cv", "letter", "questions", "interview"] as const;
export type AiTask = (typeof AI_TASKS)[number];

/**
 * US dollars per million tokens, as Anthropic listed them on 2026-12-10. A
 * request the main model declines is answered by another, so several are here.
 */
const PRICES: Partial<Record<string, { input: number; output: number }>> = {
  "claude-fable-5-2": { input: 8, output: 40 },
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-opus-4-8": { input: 5, output: 25 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

/** An estimate in US dollars, or null for a model whose price isn't known here. */
export function costOf(usage: { model: string; input: number; output: number }): number | null {
  const price = PRICES[usage.model];
  if (price === undefined) return null;
  return (usage.input * price.input + usage.output * price.output) / 1_000_000;
}
