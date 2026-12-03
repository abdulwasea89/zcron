import React from "react";
import Svg, { Rect } from "react-native-svg";

/**
 * The Zcron app icon: a barbell on a purple rounded tile. Drawn on a 96-unit
 * grid. `assets/images/splash-icon.png` is rendered from this same drawing
 * (see MARK_SVG), so the native splash and the in-app splash line up exactly.
 */
export const MARK_COLOR = "#a376ed";

const SHAPES = [
  { x: 14, y: 45, w: 68, h: 6, r: 3 },  // bar
  { x: 20, y: 35, w: 7, h: 26, r: 3.5 }, // left outer plate
  { x: 29, y: 29, w: 8, h: 38, r: 4 },  // left inner plate
  { x: 59, y: 29, w: 8, h: 38, r: 4 },  // right inner plate
  { x: 69, y: 35, w: 7, h: 26, r: 3.5 }, // right outer plate
];

/** Same drawing as an SVG string, for rasterising the native splash image. */
export const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="26" fill="${MARK_COLOR}"/>${SHAPES.map((s) => `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="#ffffff"/>`).join("")}</svg>`;

export function AppMark({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="Zcron">
      <Rect width={96} height={96} rx={26} fill={MARK_COLOR} />
      {SHAPES.map((s, i) => (
        <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill="#ffffff" />
      ))}
    </Svg>
  );
}
