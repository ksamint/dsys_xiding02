// 西顶点阵: the Rust engine and its TypeScript twin give the same answers, and the sources are what the review found:
// the master (design-system/logo.json) is B+C 推荐稿, built from the old version (the designer's vector aligned).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { type Mark, type Metrics, rustEngine, tsEngine } from "../src/dots/geometry";
import { sources } from "../src/dots/sources";

execFileSync("cargo", ["build", "--quiet", "--release", "--target", "wasm32-unknown-unknown", "--manifest-path", "src/dots/engine/Cargo.toml"], { stdio: "inherit" });
const wasm = new Uint8Array(readFileSync("src/dots/engine/target/wasm32-unknown-unknown/release/xd_dots.wasm"));
const logo = JSON.parse(readFileSync("design-system/logo.json", "utf8")) as { marks: Mark[]; retired?: { marks: Mark[] }[] };
const src = sources(readFileSync("brand/xiding-guangren-vi/brand-assets/logo-lockup-teal.svg", "utf8"), logo.marks, logo.retired?.[0]?.marks);

/** A seeded generator, so a failure can be replayed. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const jitter = (ms: readonly Mark[], r: () => number): Mark[] => ms.map((m) => ({
  x: m.x + (r() - 0.5) * 30, y: m.y + (r() - 0.5) * 30, r: m.r + (r() - 0.5) * 4, half: m.half ? m.half + (r() - 0.5) * 6 : 0, alive: r() > 0.1,
}));
const close = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} vs ${b}`);
function sameMarks(a: Mark[], b: Mark[], what: string): void {
  a.forEach((m, i) => { const n = b[i] as Mark; for (const k of ["x", "y", "r", "half"] as const) close(m[k], n[k], `${what} mark ${i} ${k}`); assert.equal(m.alive, n.alive); });
}
function sameMarksWithin(a: Mark[], b: Mark[], tol: number, what: string): void {
  a.forEach((m, i) => { const n = b[i] as Mark; for (const k of ["x", "y", "r", "half"] as const) assert.ok(Math.abs(m[k] - n[k]) < tol, `${what} mark ${i} ${k}: ${m[k]} vs ${n[k]}`); });
}
function sameMetrics(a: Metrics, b: Metrics, what: string): void {
  for (const k of ["symX", "symY", "symSize", "rowSpread", "colSpread", "refRms", "refMax", "refMaxIndex", "minGap", "gapA", "gapB", "alive", "circles", "axisOffset"] as const) close(a[k], b[k], `${what} ${k}`);
  a.ink.forEach((v, i) => close(v, b.ink[i] ?? NaN, `${what} ink ${i}`));
  a.deviations.forEach((d, i) => d.forEach((v, j) => close(v, b.deviations[i]?.[j] ?? NaN, `${what} deviation ${i}.${j}`)));
}

test("dots: the Rust engine and the TypeScript twin agree on 300 random states, snapping, spacing and moves included", async () => {
  const rust = await rustEngine(wasm);
  assert.ok(rust, "the engine loads in Node");
  const r = rng(20261128);
  for (let k = 0; k < 300; k++) {
    const ms = jitter(k % 2 ? src.master : src.vi, r), axis = 600 + (r() - 0.5) * 4, step = [0.1, 0.5, 1, 5][k % 4] ?? 1;
    sameMarks(rust.symmetrize(ms, axis), tsEngine.symmetrize(ms, axis), `symmetrize ${k}`);
    sameMarks(rust.alignRows(ms), tsEngine.alignRows(ms), `rows ${k}`);
    sameMarks(rust.alignColumns(ms), tsEngine.alignColumns(ms), `columns ${k}`);
    sameMarks(rust.snap(ms, step), tsEngine.snap(ms, step), `snap ${k}`);
    const groups = [...Array(7).keys()].map(() => Math.floor(r() * 3));
    sameMarks(rust.equalizeRows(ms, groups), tsEngine.equalizeRows(ms, groups), `equalize rows ${k}`);
    const colGroups = [...Array(6).keys()].map(() => Math.floor(r() * 3));
    sameMarks(rust.equalizeColumns(ms, colGroups), tsEngine.equalizeColumns(ms, colGroups), `equalize columns ${k}`);
    const levels = [...Array(8).keys()].map(() => r() * 1400), cxs = [...Array(4).keys()].map(() => r() * 1200), kx = 0.5 + r();
    sameMarks(rust.moveRows(ms, levels), tsEngine.moveRows(ms, levels), `move rows ${k}`);
    sameMarks(rust.moveColumns(ms, k % 2, cxs), tsEngine.moveColumns(ms, k % 2, cxs), `move columns ${k}`);
    sameMarks(rust.scaleX(ms, axis, kx), tsEngine.scaleX(ms, axis, kx), `scale x ${k}`);
    sameMetrics(rust.metrics(ms, src.vi, axis), tsEngine.metrics(ms, src.vi, axis), `metrics ${k}`);
    const box: [number, number, number, number] = [r() * 1000, r() * 1000, 0, 0];
    box[2] = box[0] + r() * 400; box[3] = box[1] + r() * 400;
    const xs = [...Array(1 + (k % 40)).keys()].map(() => Math.round(r() * 1200)), ys = [...Array(1 + (k % 30)).keys()].map(() => Math.round(r() * 1200));
    assert.deepEqual(rust.snapBox(box, xs, ys, 8), tsEngine.snapBox(box, xs, ys, 8), `snapBox ${k}`);
  }
});

test("dots: the old version (retired v2) is the VI aligned, 0.64 u RMS; the master is B+C 推荐稿 built from it", async () => {
  const { fitTo } = await import("../src/dots/sources");
  const { PROPOSALS } = await import("../src/dots/proposals");
  const { PHI, inkOf } = await import("../src/dots/geometry");
  const full = JSON.parse(readFileSync("design-system/logo.json", "utf8")) as { marks: Mark[]; retired?: { version: number; note: string; marks: Mark[] }[] };
  const old = full.retired?.find((r) => r.version === 2);
  assert.ok(old, "logo.json keeps version 2 as retired");
  assert.match(old.note, /停用/, "tagged old, do not use");
  assert.equal(src.vi.length, 32);
  assert.equal(src.vi.filter((m) => m.half > 0).length, 8, "eight pairs, on rows C to F");
  const raw = (await import("../src/dots/sources")).viMarks(readFileSync("brand/xiding-guangren-vi/brand-assets/logo-lockup-teal.svg", "utf8"));
  assert.ok(fitTo(raw, old.marks).rms < 0.7, "the VI fits the old version to 0.64 u RMS");
  const rec = (PROPOSALS.find((p) => p.id === "recommended") as (typeof PROPOSALS)[number]).build(tsEngine, old.marks, 600);
  sameMarksWithin(rec, src.master, 0.011, "the master is B+C built from the old version");
  const [l, t, r, b] = inkOf(src.master);
  assert.ok(Math.abs((b - t) / (r - l) - PHI) < 0.0005, "its ink box is φ");
  assert.ok(Math.abs(t - 36) < 1e-9 && Math.abs(b - 1392) < 1e-9, "its ink height is 1356, from 36 to 1392");
  const k = tsEngine.metrics(src.master, src.master, 600);
  assert.ok(k.symX < 1e-9 && k.symY < 1e-9 && k.rowSpread < 1e-9 && k.colSpread < 1e-9, "symmetric, level and aligned");
});

test("dots: the designer's vector is not exactly symmetric; aligning it gives the master's symmetry", () => {
  const k = tsEngine.metrics(src.vi, src.vi, 600);
  assert.ok(k.symX > 0.4, `the VI is off the axis by ${k.symX}`);
  const aligned = tsEngine.alignColumns(tsEngine.alignRows(tsEngine.symmetrize(src.vi, 600)));
  const a = tsEngine.metrics(aligned, src.vi, 600);
  assert.ok(a.symX < 1e-9 && a.rowSpread < 1e-9 && a.colSpread < 1e-9, "aligned");
  assert.ok(a.refMax < 2, `aligning moves no circle more than 2 u (${a.refMax})`);
});

test("dots: 均衡稿, the master balanced both ways: symmetric left to right and top to bottom, its centre of mass the ink's centre", async () => {
  const { balance, rowLevels, columnLevels, circlesOf } = await import("../src/dots/geometry");
  const b = balance(tsEngine, src.master, 600);
  const ys = rowLevels(b), m = rowLevels(src.master), gap = (k: number): number => (ys[k + 1] ?? 0) - (ys[k] ?? 0);
  for (const k of [0, 1, 2]) assert.ok(Math.abs(gap(k) - gap(6 - k)) < 0.011, `rows ${k + 1}–${k + 2} and ${7 - k}–${8 - k}: ${gap(k)} vs ${gap(6 - k)}`);
  assert.ok(Math.abs((ys[0] ?? 0) - (m[0] ?? 0)) < 0.006 && Math.abs((ys[7] ?? 0) - (m[7] ?? 0)) < 0.006, "the top and bottom rows stay");
  for (const set of [0, 1]) { const xs = columnLevels(b, set); for (let c = 0; c < 4; c++) assert.ok(Math.abs((xs[c] ?? 0) + (xs[3 - c] ?? 0) - 1200) < 0.011, `columns mirror, set ${set}`); }
  const cs = b.filter((q) => q.alive).flatMap(circlesOf), cx = cs.reduce((t, [x]) => t + x, 0) / cs.length, cy = cs.reduce((t, [, y]) => t + y, 0) / cs.length;
  const k = tsEngine.metrics(b, b, 600), mid = ((k.ink[1] ?? 0) + (k.ink[3] ?? 0)) / 2;
  assert.ok(Math.abs(cx - 600) < 0.01 && Math.abs(cy - mid) < 0.01, `centre of mass ${cx}, ${cy} against ${mid}`);
  const ink0 = tsEngine.metrics(src.master, src.master, 600).ink;
  k.ink.forEach((v, i) => assert.ok(Math.abs(v - (ink0[i] ?? 0)) < 0.001, `the ink box is the master's (${i}: ${v})`));
  const rust = await rustEngine(wasm);
  sameMarks((rust as NonNullable<typeof rust>) && balance(rust as NonNullable<typeof rust>, src.master, 600), b, "balance in Rust");
});

test("dots: 提案, the golden versions are φ where they say, built in Rust and TypeScript alike", async () => {
  const { PROPOSALS, facts } = await import("../src/dots/proposals");
  const { PHI, inkOf, columnLevels } = await import("../src/dots/geometry");
  const rust = (await rustEngine(wasm)) as NonNullable<Awaited<ReturnType<typeof rustEngine>>>;
  const by = (id: string, e = tsEngine) => (PROPOSALS.find((p) => p.id === id) as (typeof PROPOSALS)[number]).build(e, src.master, 600);
  for (const p of PROPOSALS) sameMarks(p.build(rust, src.master, 600), p.build(tsEngine, src.master, 600), p.id);
  const near = (a: number, b: number, tol: number, what: string): void => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} vs ${b}`);
  const a = facts(by("golden-rows"), null, src.master);
  near((a.gaps[0] ?? 0) / (a.gaps[2] ?? 1), PHI, 0.001, "A: outer gap / middle gap");
  near((a.gaps[2] ?? 0) / (a.gaps[1] ?? 1), PHI, 0.001, "A: middle gap / block gap");
  near(facts(by("golden-columns"), null, src.master).midRatio, PHI, 0.001, "B: middle rows outer / inner gap");
  const b = by("golden-columns");
  near(columnLevels(b, 0)[1] ?? 0, columnLevels(b, 1)[1] ?? 1, 0.011, "B: the columns run through");
  const [l, t, r, bt] = inkOf(by("golden-box"));
  near((bt - t) / (r - l), PHI, 0.0005, "C: the ink box is φ");
  const all = facts(by("golden-all"), null, src.master);
  near(all.hw, PHI, 0.0005, "A+B+C: ink box"); near(all.midRatio, PHI, 0.001, "A+B+C: columns");
  near(inkOf(by("golden-rows"))[3] - inkOf(by("golden-rows"))[1], 1356, 0.011, "A keeps the ink height");
});
