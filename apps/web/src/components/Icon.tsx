import type { ReactNode } from "react";

const TICK = <path d="M6 10.3l2.8 2.8L14.2 7.4" fill="none" stroke="#fff" strokeWidth="2" />;
const CHEVRON = <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />;

const outlined = (inside: ReactNode) => (
  <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    {inside}
  </g>
);

const RING = <circle cx="10" cy="10" r="8" />;

/** All drawn on 20 by 20, in the colour of the text around them. */
const SHAPES = {
  full: (
    <>
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      {TICK}
    </>
  ),
  half: (
    <>
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10 2a8 8 0 0 0 0 16z" fill="currentColor" />
    </>
  ),
  none: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="10" cy="10" r="8" strokeDasharray="3.2 3" />
      <path d="M6 10h8" />
    </g>
  ),
  question: outlined(
    <>
      {RING}
      <path d="M7.6 7.9a2.4 2.4 0 1 1 3.7 2c-.8.5-1.3 1-1.3 2M10 14.2v.4" />
    </>,
  ),
  info: outlined(
    <>
      {RING}
      <path d="M10 9v5M10 6v.4" />
    </>,
  ),
  clock: outlined(
    <>
      {RING}
      <path d="M10 5.5V10l3 2" />
    </>,
  ),
  warning: outlined(
    <>
      <path d="M10 2.4 18.3 17H1.7z" />
      <path d="M10 8v4.4M10 14.3v.4" />
    </>,
  ),
  globe: outlined(
    <>
      {RING}
      <ellipse cx="10" cy="10" rx="3.4" ry="8" />
      <path d="M2 10h16M3.5 5.6h13M3.5 14.4h13" />
    </>,
  ),
  lock: (
    <>
      <rect x="4" y="9" width="12" height="8" rx="1" fill="currentColor" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </>
  ),
  menu: <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="2" />,
  close: <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" />,
  right: CHEVRON,
  left: <g transform="rotate(180 10 10)">{CHEVRON}</g>,
  down: <g transform="rotate(90 10 10)">{CHEVRON}</g>,
  up: <g transform="rotate(-90 10 10)">{CHEVRON}</g>,
} as const;

export type IconName = keyof typeof SHAPES;

/** Decoration only: a word always says the same thing beside it. */
export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`size-5 shrink-0 ${className}`}>
      {SHAPES[name]}
    </svg>
  );
}
