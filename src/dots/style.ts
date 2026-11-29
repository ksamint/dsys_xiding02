// How a dot is drawn: a filled circle (实心圆, the logo), a circle (圆圈, an outline) or a point (细点). The same three
// styles as Xiding.mark(): the circle keeps the dot's outer radius and draws a line of `ring` units inward; the point
// is a small filled dot of `point` units; both scale with the dot's radius (tokens mark-ring and mark-point at 26.48).
export type DotStyle = "dot" | "ring" | "point";
export const DOT_STYLES: DotStyle[] = ["dot", "ring", "point"];
export const STYLE_NAMES: Record<DotStyle, [string, string]> = { dot: ["实心圆", "Filled"], ring: ["圆圈", "Circle"], point: ["细点", "Point"] };
/** The master's dot radius, the scale the line weight and point radius are given at. */
export const BASE_R = 26.48;

export interface Look { ring: number; point: number }

const f = (v: number): string => String(Math.round(v * 1000) / 1000);

/** One dot as SVG. `r` is the dot's radius as drawn; the line weight and the point radius scale with it. */
export function dotSVG(x: number, y: number, r: number, style: DotStyle, fill: string, look: Look, attrs = ""): string {
  const k = r / BASE_R;
  if (style === "ring") {
    const w = Math.min(r, look.ring * k);
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0.01, r - w / 2))}" fill="none" stroke="${fill}" stroke-width="${f(w)}"${attrs}/>`;
  }
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(style === "point" ? look.point * k : r)}" fill="${fill}"${attrs}/>`;
}
