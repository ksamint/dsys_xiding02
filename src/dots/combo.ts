/* The pieces of a combination on 组合画布: an artboard (in units, the mark's own units where a standard sets it) holding
   elements. Shared by the canvas (canvas.ts) and the usage standards (standards.ts). */
import type { DotStyle } from "./style";

/** mark: the dot mark; xiding: 西頂 in the VI's calligraphy; full: 西頂廣仁宮; latin: XIDING GUANGREN TEMPLE as the VI draws it; text: a line of type. */
export type Kind = "mark" | "xiding" | "full" | "latin" | "text";
/** teal is brand-teal, vi is the temple's vi-teal; both read from the tokens at run time. */
export type Ink = "teal" | "vi" | "black" | "white";
export interface Elem { id: string; kind: Kind; x: number; y: number; h: number; ink: Ink; text: string; font: "serif" | "sans"; weight: number; tracking: number; /** The mark only: "dots" follows the dot tab, mark by mark. */ style?: DotStyle | "dots" }
/** std: the usage standard (standards.ts) this combination was opened from. */
export interface Combo { id: string; name: string; w: number; h: number; ground: Ink; elems: Elem[]; std?: string }

export const uid = (): string => Math.random().toString(36).slice(2, 9);
export function elem(kind: Kind, x: number, y: number, h: number, ink: Ink, text = ""): Elem {
  return { id: uid(), kind, x, y, h, ink, text, font: "serif", weight: 700, tracking: 0.04 };
}
