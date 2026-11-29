// The dot editor's sources, made at build time:
// - master: the one source of the mark, design-system/logo.json (all 32 marks, drawn or not);
// - vi: the designer's own vector, the 32 dot shapes of brand/xiding-guangren-vi/brand-assets/logo-lockup-teal.svg
//   (a pair is drawn as one merged shape), fitted by least squares on the circle centres onto the version aligned
//   from it: the first retired version in logo.json, or the master before the dots were ever changed.
import { circlesOf, type Mark } from "./geometry";

const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;

export interface Fit { scale: number; tx: number; ty: number; rms: number }
export interface Sources { master: Mark[]; vi: Mark[]; fit: Fit; viRadiusPt: number; viHalfPt: number }

/** The VI symbol's dots in PDF points: one mark per shape, rows top to bottom, left to right. */
export function viMarks(lockupSvg: string): Mark[] {
  const d = [...lockupSvg.matchAll(/<path[^>]*?d="([^"]*)"[^>]*\/>/g)].map((m) => m[1] ?? "")[0] ?? "";
  const shapes = d.split(/\s(?=M\s)/).slice(1).filter((t) => new Set(t.match(NUM) ?? []).size > 4).map((t) => {
    const n = (t.match(NUM) ?? []).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const r = (y1 - y0) / 2, half = (x1 - x0 - (y1 - y0)) / 2;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r, half: half < 0.05 ? 0 : half, alive: true };
  });
  if (shapes.length !== 32) throw new Error(`the VI symbol should have 32 dot shapes, found ${shapes.length}`);
  return shapes.sort((a, b) => (Math.abs(a.y - b.y) < 2 ? a.x - b.x : a.y - b.y));
}

/** Uniform scale and offset taking one set of circle centres onto another, least squares. */
export function fitTo(from: readonly Mark[], to: readonly Mark[]): Fit {
  const a = from.flatMap(circlesOf), b = to.flatMap(circlesOf);
  if (a.length !== b.length) throw new Error(`circle counts differ: ${a.length} and ${b.length}`);
  const n = a.length, mean = (p: [number, number][], k: 0 | 1): number => p.reduce((s, c) => s + c[k], 0) / n;
  const [mx, my, Mx, My] = [mean(a, 0), mean(a, 1), mean(b, 0), mean(b, 1)];
  let num = 0, den = 0;
  a.forEach((c, i) => { const t = b[i] as [number, number]; num += (c[0] - mx) * (t[0] - Mx) + (c[1] - my) * (t[1] - My); den += (c[0] - mx) ** 2 + (c[1] - my) ** 2; });
  const scale = num / den, tx = Mx - scale * mx, ty = My - scale * my;
  const rms = Math.sqrt(a.reduce((s, c, i) => { const t = b[i] as [number, number]; return s + (scale * c[0] + tx - t[0]) ** 2 + (scale * c[1] + ty - t[1]) ** 2; }, 0) / n);
  return { scale, tx, ty, rms };
}

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

/** fitOnto: the version the VI is placed on, the one aligned from it (the first retired version, else the master). */
export function sources(lockupSvg: string, master: readonly Mark[], fitOnto: readonly Mark[] = master): Sources {
  const m = master.map((x) => ({ ...x }));
  const raw = viMarks(lockupSvg), fit = fitTo(raw, fitOnto.map((x) => ({ ...x, alive: true })));
  const vi = raw.map((v) => ({ x: r4(fit.scale * v.x + fit.tx), y: r4(fit.scale * v.y + fit.ty), r: r4(fit.scale * v.r), half: r4(fit.scale * v.half), alive: true }));
  const pair = raw.find((v) => v.half > 0);
  return { master: m, vi, fit, viRadiusPt: raw[0]?.r ?? 0, viHalfPt: pair?.half ?? 0 };
}
