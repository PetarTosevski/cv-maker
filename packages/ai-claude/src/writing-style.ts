import type { WritingStyle } from "@cv/protocol";

const PLAIN =
  "When it has neither, write plainly what was done. Never invent a number or a result to complete the pattern.";

/** How to build a line in each writing style. */
export const STYLE: Record<WritingStyle, string> = {
  auto: `Style: when the source gives a result with a number, lead with what was achieved, then the number, then how. When it gives a result without one, write what was done and what came of it. ${PLAIN}`,
  xyz: `Style: XYZ. For every source with a number, use this order: what was achieved, measured by the number, by doing what. For example "Cut calls to the office by 50% by writing a page of common questions". A source without a number can't be XYZ: write what was done and what came of it. ${PLAIN}`,
  car: `Style: CAR. In one sentence give the context if the source has it, then the action, then the result. For example "With two shops short of stock, reorganised the storeroom, so orders went out the same day". Leave out the part the source doesn't have. ${PLAIN}`,
};
