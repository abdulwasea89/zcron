import type { CSSProperties } from "react";

// Blocks on a 10 x 8 grid: [row, column, width, shade direction]. Everything else stays a dashed cell.
const BLOCKS: [number, number, number, "l" | "r"][] = [
  [1, 9, 2, "l"], [2, 6, 2, "l"], [2, 8, 3, "r"], [3, 8, 1, "r"], [3, 9, 2, "l"],
  [4, 8, 3, "r"], [5, 6, 2, "l"], [5, 8, 3, "r"], [6, 8, 1, "r"], [6, 9, 2, "l"],
  [7, 5, 2, "l"], [7, 7, 4, "r"], [8, 6, 2, "l"], [8, 8, 3, "r"],
];

/** The dashed grid with grainy blocks used in the homepage hero. Decorative. */
export function HeroBlocks({ className = "" }: { className?: string }) {
  return (
    <div className={`home-blocks ${className}`} aria-hidden="true">
      {Array.from({ length: 80 }, (_, i) => <span key={i} className="home-cell" />)}
      {BLOCKS.map(([row, col, span, dir], i) => (
        <span key={i} className="home-block" data-dir={dir} style={{ gridArea: `${row} / ${col} / span 1 / span ${span}`, "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}
