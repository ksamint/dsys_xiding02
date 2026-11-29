// The dot editor's geometry: the Rust engine (engine/src/lib.rs, compiled to WebAssembly) and its TypeScript twin.
// A mark is one circle, or a pair (half = half the distance between its two centres). Index i sits on row i / 4,
// column i % 4; its mirror partner is column 3 - i % 4 of the same row. Values are source units (u).

export interface Mark { x: number; y: number; r: number; half: number; alive: boolean }

export const STRIDE = 5;
export const COLS = 4;
export const HEAD = 18;
export const PER_MARK = 3;

export const rowOf = (i: number): number => Math.floor(i / COLS);
export const partner = (i: number): number => rowOf(i) * COLS + (COLS - 1 - (i % COLS));
/** 0 for the outer rows (A, B, G, H), 1 for the middle rows (C to F). */
export const groupOf = (row: number): number => (row >= 2 && row <= 5 ? 1 : 0);
export const ROW_NAMES = "ABCDEFGH";
export const markId = (i: number): string => `${ROW_NAMES[rowOf(i)] ?? "?"}${(i % COLS) + 1}`;

export function circlesOf(m: Mark): [number, number][] {
  return m.half > 0 ? [[m.x - m.half, m.y], [m.x + m.half, m.y]] : [[m.x, m.y]];
}

export interface Metrics {
  symX: number; symY: number; symSize: number;
  rowSpread: number; colSpread: number;
  refRms: number; refMax: number; refMaxIndex: number;
  ink: [number, number, number, number];
  minGap: number; gapA: number; gapB: number;
  alive: number; circles: number; axisOffset: number;
  deviations: [number, number, number][];
}

// ---------------- the TypeScript twin ----------------

const clone = (ms: readonly Mark[]): Mark[] => ms.map((m) => ({ ...m }));

export function symmetrizeTS(ms: readonly Mark[], axis: number): Mark[] {
  const out = clone(ms);
  for (let i = 0; i < out.length; i++) {
    const p = partner(i), a = out[i], b = out[p];
    if (p <= i || !a || !b || !a.alive || !b.alive) continue;
    const d = (b.x - a.x) / 2, y = (a.y + b.y) / 2, r = (a.r + b.r) / 2, half = (a.half + b.half) / 2;
    out[i] = { x: axis - d, y, r, half, alive: true };
    out[p] = { x: axis + d, y, r, half, alive: true };
  }
  return out;
}

export function alignRowsTS(ms: readonly Mark[]): Mark[] {
  const out = clone(ms);
  for (let row = 0; row * COLS < out.length; row++) {
    const idx = [...Array(COLS).keys()].map((c) => row * COLS + c).filter((i) => out[i]?.alive);
    if (!idx.length) continue;
    const y = idx.reduce((s, i) => s + (out[i]?.y ?? 0), 0) / idx.length;
    for (const i of idx) (out[i] as Mark).y = y;
  }
  return out;
}

/** The height of each row: the mean of its marks that are drawn, or of all its marks where none is. */
export function rowLevels(ms: readonly Mark[]): number[] {
  const out: number[] = [];
  for (let row = 0; row * COLS < ms.length; row++) {
    const all = ms.slice(row * COLS, row * COLS + COLS), live = all.filter((m) => m.alive), use = live.length ? live : all;
    out.push(use.reduce((s, m) => s + m.y, 0) / use.length);
  }
  return out;
}

/** How far each level moves so that each group's gaps are equal, the first and last levels staying (as the engine). */
export function equalizeMoves(levels: readonly number[], groups: readonly number[]): number[] {
  const moved = Array<number>(levels.length).fill(0);
  if (levels.length < 2) return moved;
  const n = levels.length - 1, group = (k: number): number => groups[k] ?? 0;
  const gaps = [...Array(n).keys()].map((k) => (levels[k + 1] ?? 0) - (levels[k] ?? 0));
  const target = [...gaps];
  for (let k = 0; k < n; k++) {
    const g = group(k);
    if (g === 0) continue;
    const members = [...Array(n).keys()].filter((j) => group(j) === g);
    target[k] = members.reduce((t, j) => t + (gaps[j] ?? 0), 0) / members.length;
  }
  const total = (levels[n] ?? 0) - (levels[0] ?? 0);
  let fixed = 0, free = 0, anyFree = false;
  for (let k = 0; k < n; k++) { if (group(k) !== 0) fixed += target[k] ?? 0; else { free += gaps[k] ?? 0; anyFree = true; } }
  if (anyFree && Math.abs(free) > 1e-12) { const scale = (total - fixed) / free; for (let k = 0; k < n; k++) if (group(k) === 0) target[k] = (gaps[k] ?? 0) * scale; }
  else if (Math.abs(fixed) > 1e-12) { const scale = total / fixed; for (let k = 0; k < n; k++) target[k] = (target[k] ?? 0) * scale; }
  let level = levels[0] ?? 0;
  for (let k = 0; k < n; k++) { level += target[k] ?? 0; moved[k + 1] = level - (levels[k + 1] ?? 0); }
  return moved;
}

/** Make the row gaps of each group equal (groups[k] for the gap between rows k and k + 1; 0 is no group), keeping
    the top and bottom rows; the gaps in no group share what is left in their own proportions. As the engine. */
export function equalizeRowsTS(ms: readonly Mark[], groups: readonly number[]): Mark[] {
  const out = clone(ms), moved = equalizeMoves(rowLevels(ms), groups);
  out.forEach((m, i) => { m.y += moved[rowOf(i)] ?? 0; });
  return out;
}

/** The x of each column of a set of rows (0: the outer rows A, B, G, H; 1: the middle rows C to F). As the engine. */
export function columnLevels(ms: readonly Mark[], set: number): number[] {
  return [...Array(COLS).keys()].map((col) => {
    const all = ms.filter((_, i) => i % COLS === col && groupOf(rowOf(i)) === set), live = all.filter((m) => m.alive), use = live.length ? live : all;
    return use.reduce((t, m) => t + m.x, 0) / Math.max(1, use.length);
  });
}

/** Make the column gaps of each group equal (groups[set * 3 + k]), keeping each set's outermost columns. As the engine. */
export function equalizeColumnsTS(ms: readonly Mark[], groups: readonly number[]): Mark[] {
  let out = clone(ms);
  for (let set = 0; set < 2; set++) {
    const g = [...Array(COLS - 1).keys()].map((k) => groups[set * (COLS - 1) + k] ?? 0);
    if (g.every((v) => v === 0)) continue;
    const moved = equalizeMoves(columnLevels(out, set), g);
    out = out.map((m, i) => (groupOf(rowOf(i)) === set ? { ...m, x: m.x + (moved[i % COLS] ?? 0) } : m));
  }
  return out;
}

/** Move each row to a level (as the engine). */
export function moveRowsTS(ms: readonly Mark[], levels: readonly number[]): Mark[] {
  const now = rowLevels(ms);
  return ms.map((m, i) => { const to = levels[rowOf(i)], at = now[rowOf(i)]; return to === undefined || at === undefined ? { ...m } : { ...m, y: m.y + (to - at) }; });
}
/** Move each column of a set of rows (0: outer, 1: middle) to an x (as the engine). */
export function moveColumnsTS(ms: readonly Mark[], set: number, xs: readonly number[]): Mark[] {
  const now = columnLevels(ms, set);
  return ms.map((m, i) => { if (groupOf(rowOf(i)) !== set) return { ...m }; const to = xs[i % COLS], at = now[i % COLS]; return to === undefined || at === undefined ? { ...m } : { ...m, x: m.x + (to - at) }; });
}
/** Scale every centre's distance from the axis by k; sizes and pair spacing stay (as the engine). */
export function scaleXTS(ms: readonly Mark[], axis: number, k: number): Mark[] {
  return ms.map((m) => ({ ...m, x: axis + (m.x - axis) * k }));
}

export function alignColumnsTS(ms: readonly Mark[]): Mark[] {
  const out = clone(ms);
  for (let group = 0; group < 2; group++) {
    for (let col = 0; col < COLS; col++) {
      const idx = out.map((_, i) => i).filter((i) => i % COLS === col && groupOf(rowOf(i)) === group && out[i]?.alive);
      if (!idx.length) continue;
      const x = idx.reduce((s, i) => s + (out[i]?.x ?? 0), 0) / idx.length;
      for (const i of idx) (out[i] as Mark).x = x;
    }
  }
  return out;
}

/** Rust's f64::round: halves go away from zero. */
const roundAway = (v: number): number => Math.sign(v) * Math.round(Math.abs(v));

export function snapTS(ms: readonly Mark[], step: number): Mark[] {
  const out = clone(ms);
  if (!(step > 0)) return out;
  const h = step / 2;
  for (const m of out) {
    m.x = roundAway(m.x / step) * step;
    m.y = roundAway(m.y / step) * step;
    m.r = roundAway(m.r / h) * h;
    m.half = roundAway(m.half / h) * h;
  }
  return out;
}

export function metricsTS(ms: readonly Mark[], ref: readonly Mark[], axis: number): Metrics {
  const n = ms.length;
  let symX = 0, symY = 0, symSize = 0;
  for (let i = 0; i < n; i++) {
    const p = partner(i), a = ms[i], b = ms[p];
    if (p <= i || !a || !b || !a.alive || !b.alive) continue;
    symX = Math.max(symX, Math.abs((a.x + b.x) / 2 - axis));
    symY = Math.max(symY, Math.abs(a.y - b.y));
    symSize = Math.max(symSize, Math.abs(a.r - b.r), Math.abs(a.half - b.half));
  }
  let rowSpread = 0;
  for (let row = 0; row * COLS < n; row++) {
    const ys = [...Array(COLS).keys()].map((c) => ms[row * COLS + c]).filter((m): m is Mark => !!m?.alive).map((m) => m.y);
    if (ys.length) rowSpread = Math.max(rowSpread, Math.max(...ys) - Math.min(...ys));
  }
  let colSpread = 0;
  for (let group = 0; group < 2; group++) {
    for (let col = 0; col < COLS; col++) {
      const xs = ms.filter((m, i) => i % COLS === col && groupOf(rowOf(i)) === group && m.alive).map((m) => m.x);
      if (xs.length) colSpread = Math.max(colSpread, Math.max(...xs) - Math.min(...xs));
    }
  }
  let sum2 = 0, count = 0, refMax = 0, refMaxIndex = -1;
  const deviations: [number, number, number][] = ms.map(() => [0, 0, 0]);
  ms.forEach((m, i) => {
    const r = ref[i];
    if (!r || !m.alive) return;
    deviations[i] = [m.x - r.x, m.y - r.y, m.r - r.r];
    const mc = circlesOf(m), rc = circlesOf(r);
    const errs = [Math.hypot((mc[0]?.[0] ?? 0) - (rc[0]?.[0] ?? 0), (mc[0]?.[1] ?? 0) - (rc[0]?.[1] ?? 0))];
    const m2 = mc[1], r2 = rc[1];
    if (m2 && r2) errs.push(Math.hypot(m2[0] - r2[0], m2[1] - r2[1]));
    for (const e of errs) {
      sum2 += e * e; count++;
      if (e > refMax) { refMax = e; refMaxIndex = i; }
    }
  });
  const refRms = count ? Math.sqrt(sum2 / count) : 0;
  let ink: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  const cs: [number, number, number, number][] = [];
  ms.forEach((m, i) => {
    if (!m.alive) return;
    for (const [x, y] of circlesOf(m)) {
      ink = [Math.min(ink[0], x - m.r), Math.min(ink[1], y - m.r), Math.max(ink[2], x + m.r), Math.max(ink[3], y + m.r)];
      cs.push([i, x, y, m.r]);
    }
  });
  if (!cs.length) ink = [0, 0, 0, 0];
  let minGap = Infinity, gapA = -1, gapB = -1;
  for (let a = 0; a < cs.length; a++) {
    for (let b = a + 1; b < cs.length; b++) {
      const ca = cs[a] as [number, number, number, number], cb = cs[b] as [number, number, number, number];
      if (ca[0] === cb[0]) continue;
      const gap = Math.sqrt((ca[1] - cb[1]) ** 2 + (ca[2] - cb[2]) ** 2) - ca[3] - cb[3];
      if (gap < minGap) { minGap = gap; gapA = ca[0]; gapB = cb[0]; }
    }
  }
  if (!Number.isFinite(minGap)) minGap = 0;
  return {
    symX, symY, symSize, rowSpread, colSpread, refRms, refMax, refMaxIndex, ink, minGap, gapA, gapB,
    alive: ms.filter((m) => m.alive).length, circles: cs.length, axisOffset: cs.length ? (ink[0] + ink[2]) / 2 - axis : 0,
    deviations,
  };
}

/** One axis of a snap: how far to move, the guide it met, which edge met it (0 start, 1 centre, 2 end). */
export interface AxisSnap { delta: number; guide: number; edge: number }
export interface BoxSnap { x: AxisSnap | null; y: AxisSnap | null }

/** The nearest of a box's start, centre and end to any guide, within `threshold`; ties go to the earlier edge. */
export function snapAxisTS(start: number, end: number, guides: readonly number[], threshold: number): AxisSnap | null {
  let best: AxisSnap | null = null;
  [start, (start + end) / 2, end].forEach((c, edge) => {
    for (const g of guides) {
      const d = g - c;
      if (Math.abs(d) > threshold) continue;
      if (!best || Math.abs(d) < Math.abs(best.delta)) best = { delta: d, guide: g, edge };
    }
  });
  return best;
}
export function snapBoxTS(box: readonly [number, number, number, number], xs: readonly number[], ys: readonly number[], threshold: number): BoxSnap {
  return { x: snapAxisTS(box[0], box[2], xs, threshold), y: snapAxisTS(box[1], box[3], ys, threshold) };
}

// ---------------- the Rust engine ----------------

interface DotsExports {
  memory: WebAssembly.Memory;
  state_ptr(): number; reference_ptr(): number; output_ptr(): number; max_marks(): number;
  op_symmetrize(n: number, axis: number): void; op_align_rows(n: number): void; op_align_columns(n: number): void;
  op_snap(n: number, step: number): void; row_groups_ptr(): number; op_equalize_rows(n: number, gaps: number): void; op_equalize_columns(n: number, gaps: number): void;
  op_move_rows(n: number, len: number): void; op_move_columns(n: number, set: number, len: number): void; op_scale_x(n: number, axis: number, k: number): void; op_metrics(n: number, axis: number): number;
  guides_ptr(): number; guides_capacity(): number; snapped_ptr(): number; op_snap_box(nx: number, ny: number, threshold: number): number;
}

export interface Engine {
  name: string;
  symmetrize(ms: readonly Mark[], axis: number): Mark[];
  alignRows(ms: readonly Mark[]): Mark[];
  alignColumns(ms: readonly Mark[]): Mark[];
  equalizeRows(ms: readonly Mark[], groups: readonly number[]): Mark[];
  equalizeColumns(ms: readonly Mark[], groups: readonly number[]): Mark[];
  moveRows(ms: readonly Mark[], levels: readonly number[]): Mark[];
  moveColumns(ms: readonly Mark[], set: number, xs: readonly number[]): Mark[];
  scaleX(ms: readonly Mark[], axis: number, k: number): Mark[];
  snap(ms: readonly Mark[], step: number): Mark[];
  metrics(ms: readonly Mark[], ref: readonly Mark[], axis: number): Metrics;
  snapBox(box: readonly [number, number, number, number], xs: readonly number[], ys: readonly number[], threshold: number): BoxSnap;
}

export const tsEngine: Engine = {
  name: "TypeScript", symmetrize: symmetrizeTS, alignRows: alignRowsTS, alignColumns: alignColumnsTS, equalizeRows: equalizeRowsTS, equalizeColumns: equalizeColumnsTS, moveRows: moveRowsTS, moveColumns: moveColumnsTS, scaleX: scaleXTS, snap: snapTS, metrics: metricsTS, snapBox: snapBoxTS,
};

/** The Rust engine from its WebAssembly bytes, or null where WebAssembly is refused. */
export async function rustEngine(bytes: Uint8Array): Promise<Engine | null> {
  if (typeof WebAssembly === "undefined" || !bytes.length) return null;
  try {
    const { instance } = (await WebAssembly.instantiate(bytes as Uint8Array<ArrayBuffer>, {})) as WebAssembly.WebAssemblyInstantiatedSource;
    const ex = instance.exports as unknown as DotsExports;
    const cap = ex.max_marks();
    const view = (ptr: number, len: number): Float64Array => new Float64Array(ex.memory.buffer, ptr, len);
    const put = (ptr: number, ms: readonly Mark[]): void => {
      const b = view(ptr, ms.length * STRIDE);
      ms.forEach((m, i) => { b.set([m.x, m.y, m.r, m.half, m.alive ? 1 : 0], i * STRIDE); });
    };
    const take = (n: number): Mark[] => {
      const b = view(ex.state_ptr(), n * STRIDE);
      return [...Array(n).keys()].map((i) => ({ x: b[i * STRIDE] ?? 0, y: b[i * STRIDE + 1] ?? 0, r: b[i * STRIDE + 2] ?? 0, half: b[i * STRIDE + 3] ?? 0, alive: (b[i * STRIDE + 4] ?? 0) !== 0 }));
    };
    const op = (ms: readonly Mark[], f: (n: number) => void): Mark[] => {
      if (ms.length > cap) throw new Error("too many marks for the engine");
      put(ex.state_ptr(), ms); f(ms.length); return take(ms.length);
    };
    return {
      name: "Rust · WebAssembly",
      symmetrize: (ms, axis) => op(ms, (n) => ex.op_symmetrize(n, axis)),
      alignRows: (ms) => op(ms, (n) => ex.op_align_rows(n)),
      alignColumns: (ms) => op(ms, (n) => ex.op_align_columns(n)),
      equalizeRows: (ms, groups) => op(ms, (n) => { view(ex.row_groups_ptr(), groups.length).set(groups); ex.op_equalize_rows(n, groups.length); }),
      equalizeColumns: (ms, groups) => op(ms, (n) => { view(ex.row_groups_ptr(), groups.length).set(groups); ex.op_equalize_columns(n, groups.length); }),
      moveRows: (ms, levels) => op(ms, (n) => { view(ex.row_groups_ptr(), levels.length).set(levels); ex.op_move_rows(n, levels.length); }),
      moveColumns: (ms, set, xs) => op(ms, (n) => { view(ex.row_groups_ptr(), xs.length).set(xs); ex.op_move_columns(n, set, xs.length); }),
      scaleX: (ms, axis, k) => op(ms, (n) => ex.op_scale_x(n, axis, k)),
      snap: (ms, step) => op(ms, (n) => ex.op_snap(n, step)),
      metrics: (ms, ref, axis) => {
        put(ex.state_ptr(), ms); put(ex.reference_ptr(), ref);
        const len = ex.op_metrics(ms.length, axis), o = view(ex.output_ptr(), len), g = (k: number): number => o[k] ?? 0;
        return {
          symX: g(0), symY: g(1), symSize: g(2), rowSpread: g(3), colSpread: g(4), refRms: g(5), refMax: g(6), refMaxIndex: g(7),
          ink: [g(8), g(9), g(10), g(11)], minGap: g(12), gapA: g(13), gapB: g(14), alive: g(15), circles: g(16), axisOffset: g(17),
          deviations: ms.map((_, i) => [g(HEAD + i * PER_MARK), g(HEAD + i * PER_MARK + 1), g(HEAD + i * PER_MARK + 2)]),
        };
      },
      snapBox: (box, xs, ys, threshold) => {
        if (4 + xs.length + ys.length > ex.guides_capacity()) return snapBoxTS(box, xs, ys, threshold);
        const buf = view(ex.guides_ptr(), 4 + xs.length + ys.length);
        buf.set(box, 0); buf.set(xs, 4); buf.set(ys, 4 + xs.length);
        const mask = ex.op_snap_box(xs.length, ys.length, threshold), o = view(ex.snapped_ptr(), 6), g = (k: number): number => o[k] ?? 0;
        return {
          x: mask & 1 ? { delta: g(0), guide: g(2), edge: g(4) } : null,
          y: mask & 2 ? { delta: g(1), guide: g(3), edge: g(5) } : null,
        };
      },
    };
  } catch {
    return null;
  }
}

/** The row gaps paired with their mirror (1–2 with 7–8, 2–3 with 6–7, 3–4 with 5–6; 4–5 is the centre). */
export const MIRROR_ROWS = [1, 2, 3, 0, 3, 2, 1] as const;
/** 均衡稿 · balanced both ways: mirrored about the axis, rows level, columns aligned, each mirror pair of row gaps
    equal with the top and bottom rows kept (so the mark is also symmetric top to bottom and its centre of mass is the
    centre of its ink), rounded to 0.01 u. Every step is an engine operation. */
export function balance(e: Engine, ms: readonly Mark[], axis: number): Mark[] {
  return e.snap(e.equalizeRows(e.alignColumns(e.alignRows(e.symmetrize(ms, axis))), MIRROR_ROWS), 0.01);
}

// ---------------- 提案 · proposals: the golden ratio ----------------

export const PHI = (1 + Math.sqrt(5)) / 2;
/** The ink box of the drawn marks. */
export function inkOf(ms: readonly Mark[]): [number, number, number, number] {
  const live = ms.filter((m) => m.alive), cs = live.flatMap((m) => circlesOf(m).map(([x, y]) => [x, y, m.r] as const));
  if (!cs.length) return [0, 0, 0, 0];
  return [Math.min(...cs.map(([x, , r]) => x - r)), Math.min(...cs.map(([, y, r]) => y - r)), Math.max(...cs.map(([x, , r]) => x + r)), Math.max(...cs.map(([, y, r]) => y + r))];
}
/** A 黄金节奏: row gaps in the progression 1 : φ : φ² (block gap : middle gaps : outer gaps), the three middle gaps
    equal, the top and bottom rows kept. */
export function goldenRows(e: Engine, ms: readonly Mark[]): Mark[] {
  const ys = rowLevels(ms), first = ys[0] ?? 0, span = (ys[ys.length - 1] ?? 0) - first;
  const m = span / (2 * PHI + 2 / PHI + 3), gaps = [PHI * m, m / PHI, m, m, m, m / PHI, PHI * m];
  const levels = [first];
  for (const g of gaps) levels.push((levels[levels.length - 1] ?? 0) + g);
  return e.moveRows(ms, levels);
}
/** B 黄金列: in the middle rows the outer gap is φ times the inner one (their span kept), and the outer rows' inner
    columns stand on the pairs' centres, so the columns run through. */
export function goldenColumns(e: Engine, ms: readonly Mark[]): Mark[] {
  const mid = columnLevels(ms, 1), out = columnLevels(ms, 0), a = mid[0] ?? 0, d = mid[3] ?? 0, inner = (d - a) / (2 * PHI + 1);
  const xs = [a, a + PHI * inner, a + PHI * inner + inner, d];
  return e.moveColumns(e.moveColumns(ms, 1, xs), 0, [out[0] ?? 0, xs[1] ?? 0, xs[2] ?? 0, out[3] ?? 0]);
}
/** C 黄金外框: the centres drawn in towards the axis so that the ink box is φ tall to 1 wide; sizes stay. */
export function goldenBox(e: Engine, ms: readonly Mark[], axis: number): Mark[] {
  const [l, t, r, b] = inkOf(ms), radius = ms.find((m) => m.alive)?.r ?? 0, half = (r - l) / 2;
  const k = ((b - t) / PHI / 2 - radius) / (half - radius);
  return e.scaleX(ms, axis, k);
}
