"use client";

import { useEffect, useRef, useState } from "react";

interface Line {
  path: string;
  end: { x: number; y: number };
  color: string;
}

const PAIRS = [
  { from: "[data-row].border-pencil", to: "[data-line=selected]", side: 1, color: "text-pencil" },
  { from: "[data-check]", to: "[data-doubt=current]", side: -1, color: "text-check" },
] as const;

/**
 * Ties the picked line of the CV to its reason, and the words in question to
 * their check. Only drawn where the three columns stand side by side.
 */
export function Connectors({ watch }: { watch: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    const board = svg.current?.parentElement;
    if (!board) return;
    // Told once at the start and then at every change of size.
    const observer = new ResizeObserver(() => setLines(measure(board)));
    observer.observe(board);
    for (const child of board.children) observer.observe(child);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full max-wide:hidden"
    >
      {lines.map(({ path, end, color }) => (
        <g key={color} className={color}>
          <path d={path} fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx={end.x} cy={end.y} r="3.5" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

function measure(board: Element): Line[] {
  const origin = board.getBoundingClientRect();
  return PAIRS.flatMap(({ from, to, side, color }) => {
    const start = board.querySelector(from)?.getBoundingClientRect();
    const target = board.querySelector(to)?.getClientRects()[0];
    const sheet = board.querySelector("[data-sheet]")?.getBoundingClientRect();
    if (!start || !target || !sheet) return [];
    const x1 = (side === 1 ? start.right : start.left) - origin.left;
    const y1 = start.top + Math.min(start.height / 2, 28) - origin.top;
    // Ends in the margin of the sheet, so it never crosses the text.
    const x2 =
      side === 1
        ? Math.max(target.left - 8, sheet.left + 12) - origin.left
        : Math.min(sheet.right - 28, sheet.right) - origin.left;
    const y2 = target.top + target.height / 2 - origin.top;
    const bend = (x2 - x1) / 2;
    const path = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
    return [{ path, end: { x: x2, y: y2 }, color }];
  });
}
