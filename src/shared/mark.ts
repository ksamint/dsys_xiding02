/* The Xiding mark: 32 marks in 8 rows, 40 circles, in source units. One source: design-system/logo.json, edited in
   西顶点阵 (src/dots) and applied by `npm run logo:apply`, which writes the block below; tests/logo.test.ts fails if
   it differs. */

// @logo:begin
// written by `npm run logo:apply` from design-system/logo.json; edit the mark in 西顶点阵, not here
const LOGO: readonly { id: string; x: number; y: number; r: number; half: number }[] = [
  { id: "A1", x: 341.38, y: 62.48, r: 26.48, half: 0 },
  { id: "A2", x: 507.33, y: 62.48, r: 26.48, half: 0 },
  { id: "A3", x: 692.67, y: 62.48, r: 26.48, half: 0 },
  { id: "A4", x: 858.62, y: 62.48, r: 26.48, half: 0 },
  { id: "B1", x: 341.38, y: 315.72, r: 26.48, half: 0 },
  { id: "B2", x: 507.33, y: 315.72, r: 26.48, half: 0 },
  { id: "B3", x: 692.67, y: 315.72, r: 26.48, half: 0 },
  { id: "B4", x: 858.62, y: 315.72, r: 26.48, half: 0 },
  { id: "C1", x: 207.45, y: 458.04, r: 26.48, half: 0 },
  { id: "C2", x: 507.33, y: 458.04, r: 26.48, half: 20.49 },
  { id: "C3", x: 692.67, y: 458.04, r: 26.48, half: 20.49 },
  { id: "C4", x: 992.55, y: 458.04, r: 26.48, half: 0 },
  { id: "D1", x: 207.45, y: 625.08, r: 26.48, half: 0 },
  { id: "D2", x: 507.33, y: 625.08, r: 26.48, half: 20.49 },
  { id: "D3", x: 692.67, y: 625.08, r: 26.48, half: 20.49 },
  { id: "D4", x: 992.55, y: 625.08, r: 26.48, half: 0 },
  { id: "E1", x: 207.45, y: 802.92, r: 26.48, half: 0 },
  { id: "E2", x: 507.33, y: 802.92, r: 26.48, half: 20.49 },
  { id: "E3", x: 692.67, y: 802.92, r: 26.48, half: 20.49 },
  { id: "E4", x: 992.55, y: 802.92, r: 26.48, half: 0 },
  { id: "F1", x: 207.45, y: 969.96, r: 26.48, half: 0 },
  { id: "F2", x: 507.33, y: 969.96, r: 26.48, half: 20.49 },
  { id: "F3", x: 692.67, y: 969.96, r: 26.48, half: 20.49 },
  { id: "F4", x: 992.55, y: 969.96, r: 26.48, half: 0 },
  { id: "G1", x: 341.38, y: 1112.28, r: 26.48, half: 0 },
  { id: "G2", x: 507.33, y: 1112.28, r: 26.48, half: 0 },
  { id: "G3", x: 692.67, y: 1112.28, r: 26.48, half: 0 },
  { id: "G4", x: 858.62, y: 1112.28, r: 26.48, half: 0 },
  { id: "H1", x: 341.38, y: 1365.52, r: 26.48, half: 0 },
  { id: "H2", x: 507.33, y: 1365.52, r: 26.48, half: 0 },
  { id: "H3", x: 692.67, y: 1365.52, r: 26.48, half: 0 },
  { id: "H4", x: 858.62, y: 1365.52, r: 26.48, half: 0 },
];
const R = 26.48;
const BOUNDS = { left: 180.97, right: 1019.03, top: 36, bottom: 1392 } as const;
const CLEAR = 140;
const RING = 6;
const POINT = 4;
// @logo:end

export interface Circle { cx: number; cy: number; r: number }

export function circles(): Circle[] {
  return LOGO.flatMap((m): Circle[] => (m.half ? [{ cx: m.x - m.half, cy: m.y, r: m.r }, { cx: m.x + m.half, cy: m.y, r: m.r }] : [{ cx: m.x, cy: m.y, r: m.r }]));
}

export interface MarkOptions {
  /** dot is the logo. point and ring are for large, quiet uses. */
  style?: "dot" | "ring" | "point";
  title?: string;
  /** Leave out the clear space, for places that supply their own. */
  tight?: boolean;
  /** Let the dots assemble one by one when the mark first appears. */
  assemble?: boolean;
}

const n = (v: number): string => (Math.round(v * 100) / 100).toString();

/** The mark as inline SVG in the surrounding text colour, with its clear space. */
export function markSvg(o: MarkOptions = {}): string {
  const style = o.style ?? "dot";
  const pad = o.tight ? R + 4 : CLEAR;
  const x = BOUNDS.left - pad;
  const y = BOUNDS.top - pad;
  const w = BOUNDS.right - BOUNDS.left + 2 * pad;
  const h = BOUNDS.bottom - BOUNDS.top + 2 * pad;
  const i = (k: number): string => (o.assemble ? ` style="--i:${k}"` : "");
  const body = circles()
    .map((c, k) =>
      style === "ring"
        ? `<circle cx="${n(c.cx)}" cy="${n(c.cy)}" r="${n(c.r - RING / 2)}" fill="none" stroke="currentColor" stroke-width="${RING}"${i(k)}/>`
        : `<circle cx="${n(c.cx)}" cy="${n(c.cy)}" r="${style === "point" ? POINT : n(c.r)}" fill="currentColor"${i(k)}/>`,
    )
    .join("");
  const label = o.title ? ` role="img" aria-label="${o.title}"` : ` aria-hidden="true"`;
  return `<svg class="xd-mark${o.assemble ? " xd-mark--assemble" : ""}" xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} ${n(y)} ${n(w)} ${n(h)}"${label}>${body}</svg>`;
}

/** The pair dot: the mark's own two overlapping dots, used between two names or two facts on one line. */
export const PAIR = `<svg class="xd-pair" viewBox="0 0 67.26 38" aria-hidden="true"><circle cx="19" cy="19" r="19"/><circle cx="48.26" cy="19" r="19"/></svg>`;

export function brandRow(parts: readonly string[]): string {
  return `<span class="xd-brandrow">${parts.map((p) => `<span>${p}</span>`).join(PAIR)}</span>`;
}
