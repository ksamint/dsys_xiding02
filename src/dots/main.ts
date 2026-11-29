/* 西顶点阵 · the dot editor. Every mark of the 西顶 mark can be selected, moved, resized, deleted and restored, then
   aligned (mirror symmetry, rows, columns, a snap step) and measured against a reference: the master (the one
   source, design-system/logo.json), the designer's vector (the VI) or the latest saved. 保存为最新 keeps the adjusted
   mark and the canvas's combinations in the editor's shared store, for `npm run logo:apply`. Geometry runs in the Rust engine (WebAssembly), with
   the TypeScript twin where WebAssembly is refused. Runs in the browser; scripts/dots.ts inlines the data. */
import { type CanvasApi, type CanvasData, mountCanvas } from "./canvas";
import { type LogoFile, mountCollection } from "./collection";
import { mountProposals } from "./proposals";
import { COLS, type Engine, MIRROR_ROWS, type Mark, type Metrics, balance, circlesOf, columnLevels, markId, partner, rowLevels, rowOf, rustEngine, tsEngine } from "./geometry";
import { DOT_STYLES, type DotStyle, STYLE_NAMES, dotSVG } from "./style";
import { type Decision, type LatestCanvas, type LatestMaster, type Store, connect } from "./store";
import { TOKENS } from "../shared/tokens";

type SourceId = "master" | "balanced" | "vi" | "latest" | "old";
type Colorway = "teal" | "ink" | "night" | "tealInk" | "custom";
interface DotsData {
  sources: Record<"master" | "vi", Mark[]>;
  logo: { version: number; adopted: string; ring: number; point: number; combinations: unknown[]; usage: Record<string, Decision>;
    /** Versions the dots replaced: references only, tagged old, never a start. */
    retired: { version: number; adopted: string; retired: string; note: string; marks: Mark[] }[] };
  fit: { scale: number; rms: number };
  axis: number;
  clear: number;
  bounds: { left: number; right: number; top: number; bottom: number };
  wasm: string;
  source: { repo: string; commit: string; date: string };
  canvas: Omit<CanvasData, "bounds" | "clear">;
  /** design-system/assets/Logos, as the exact files: SVG text, PNG in base64. */
  files: LogoFile[];
}
interface State {
  marks: Mark[];
  start: SourceId;
  reference: SourceId;
  selected: number;
  mirror: boolean;
  step: number;
  exaggerate: number;
  zoom: number;
  colorway: Colorway;
  /** The custom colourway, for studies: dot ink and ground. */
  ink: string;
  ground: string;
  /** How every dot is drawn, and per mark an override (null follows the whole). */
  style: DotStyle;
  styles: (DotStyle | null)[];
  ring: number;
  point: number;
  /** edit: the editing view. side: the reference beside the adjusted mark. overlay: one over the other. */
  view: "edit" | "side" | "overlay";
  show: { guides: boolean; tangents: boolean; hcenter: boolean; reference: boolean; deviation: boolean; clear: boolean; labels: boolean };
  /** What is drawn: cur, the dots being edited; ref, the reference (overlay and side by side); notes, every guide,
      measurement, arrow and label. Off hides it, for a clean look or a plain comparison. */
  layers: { cur: boolean; ref: boolean; notes: boolean };
  grid: number;
  customX: number[];
  customY: number[];
  /** 间距: the row and column gaps drawn as dimensions; groups[k] (0: none) for the gap between row k + 1 and k + 2. */
  spacing: { rows: boolean; cols: boolean; edge: boolean; groups: number[]; colGroups: number[] };
}

const data = JSON.parse(document.getElementById("xd-dots-data")?.textContent ?? "{}") as DotsData;
const $ = <T extends Element = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d);
const SOURCE_NAMES: Record<SourceId, [string, string]> = {
  master: ["现行标准", "Master · logo.json"], balanced: ["均衡稿", "Balanced · proposal"], vi: ["设计原稿", "VI vector"], latest: ["最新保存", "Latest saved"], old: ["旧版 · 停用", "Old · do not use"],
};
const COLORWAYS: Record<Exclude<Colorway, "custom">, { zh: string; bg: string; fg: string }> = {
  teal: { zh: "白点 · 庙青底", bg: "var(--brand-teal)", fg: "var(--brand-white)" },
  ink: { zh: "黑点 · 白底", bg: "var(--brand-white)", fg: "var(--brand-black)" },
  night: { zh: "白点 · 黑底", bg: "var(--brand-black)", fg: "var(--brand-white)" },
  tealInk: { zh: "庙青点 · 白底", bg: "var(--brand-white)", fg: "var(--brand-teal)" },
};
const HEX: Record<string, string> = { "var(--brand-teal)": TOKENS["brand-teal"], "var(--brand-white)": TOKENS["brand-white"], "var(--brand-black)": TOKENS["brand-black"] };
/** The colours in use: a brand colourway as tokens and hex, or the custom pair. */
function colours(): { bg: string; fg: string; bgHex: string; fgHex: string } {
  if (state.colorway === "custom") return { bg: state.ground, fg: state.ink, bgHex: state.ground, fgHex: state.ink };
  const c = COLORWAYS[state.colorway];
  return { bg: c.bg, fg: c.fg, bgHex: HEX[c.bg] ?? TOKENS["brand-white"], fgHex: HEX[c.fg] ?? TOKENS["brand-black"] };
}
const STORE = "xd-dots-v3";
const AXIS = data.axis, B = data.bounds, PAD = data.clear;
const FRAME = { x: B.left - PAD, y: B.top - PAD, w: B.right - B.left + 2 * PAD, h: B.bottom - B.top + 2 * PAD };

const copy = (ms: readonly Mark[]): Mark[] => ms.map((m) => ({ ...m }));
/** The references: the master and the designer's vector from the build, the latest saved from the shared store. */
/** The last version the dots replaced, if any: shown as a reference only, never offered as a start. */
const OLD = data.logo.retired[data.logo.retired.length - 1] ?? null;
// 均衡稿: the version the proposals started from (the old one, once the master moved on) balanced both ways by the
// engine's own steps (geometry.ts balance): the historical proposal
const SRC: Record<SourceId, Mark[]> = { master: data.sources.master, balanced: balance(tsEngine, OLD?.marks ?? data.sources.master, data.axis), vi: data.sources.vi, latest: copy(data.sources.master),
  old: copy(OLD?.marks ?? data.sources.master) };
const fresh = (id: SourceId): Mark[] => copy(SRC[id]);
/** The source the dots now equal, if any (within 0.005 u), so the comparison can name both sides. */
function sameAs(): SourceId | null {
  const same = (a: readonly Mark[]): boolean => a.length === state.marks.length && a.every((m, i) => { const n = state.marks[i]; return !!n && m.alive === n.alive && Math.abs(m.x - n.x) < 0.005 && Math.abs(m.y - n.y) < 0.005 && Math.abs(m.r - n.r) < 0.005 && Math.abs(m.half - n.half) < 0.005; });
  return (["master", "balanced", "vi"] as SourceId[]).find((k) => same(SRC[k])) ?? null;
}
const styleOf = (i: number): DotStyle => state.styles[i] ?? state.style;
const look = (): { ring: number; point: number } => ({ ring: state.ring, point: state.point });

// ---------------- 间距 · spacing ----------------
/** The owner's first pairs (2026-11-29): rows 1–2 with 7–8, rows 3–4 with 6–7. */
const MY_PAIRS = [1, 0, 2, 0, 0, 2, 1];
/** Top and bottom mirrored, the owner's choice since (2–3 with 6–7): 1–2 with 7–8, 2–3 with 6–7, 3–4 with 5–6. */
const MIRROR_PAIRS = [...MIRROR_ROWS];
/** Column gaps, three per set (outer rows, then middle rows): left and right paired. */
const COL_MIRROR = [1, 0, 1, 2, 0, 2];
const SETS = ["外行 A B G H", "中行 C–F"];
const GROUP_NAMES = ["—", "甲", "乙", "丙", "丁"];
const GROUP_COLOURS = ["var(--muted)", TOKENS["tool-guide"], TOKENS["tool-group-blue"], TOKENS["tool-group-orange"], TOKENS["tool-group-violet"]];
/** Within this, two gaps read as equal (u). */
const EQUAL = 0.05;
interface Gap { k: number; from: number; to: number; centre: number; edge: number; group: number }
function rowGaps(): Gap[] {
  const ys = rowLevels(state.marks);
  const radius = (row: number): number => { const ms = state.marks.slice(row * COLS, row * COLS + COLS).filter((m) => m.alive); return ms.length ? ms.reduce((t, m) => t + m.r, 0) / ms.length : 0; };
  return ys.slice(0, -1).map((y, k) => {
    const to = ys[k + 1] ?? y, centre = to - y;
    return { k, from: y, to, centre, edge: centre - radius(k) - radius(k + 1), group: state.spacing.groups[k] ?? 0 };
  });
}
/** Each group's gaps and how far apart they are (largest minus smallest). */
function groupSpread(gaps: Gap[]): Map<number, { gaps: Gap[]; spread: number }> {
  const out = new Map<number, { gaps: Gap[]; spread: number }>();
  for (const g of gaps) { if (!g.group) continue; const e = out.get(g.group) ?? { gaps: [], spread: 0 }; e.gaps.push(g); out.set(g.group, e); }
  for (const e of out.values()) { const v = e.gaps.map((g) => (state.spacing.edge ? g.edge : g.centre)); e.spread = Math.max(...v) - Math.min(...v); }
  return out;
}
/** The column positions (mark centres) of the outer rows (A, B, G, H) and of the middle rows (C to F). */
function columnSets(): { name: string; xs: number[]; groups: number[]; spread: Map<number, number> }[] {
  return [0, 1].map((set) => {
    const xs = columnLevels(state.marks, set), groups = state.spacing.colGroups.slice(set * 3, set * 3 + 3), d = xs.slice(1).map((x, i) => x - (xs[i] ?? x));
    const spread = new Map<number, number>();
    for (const g of new Set(groups.filter(Boolean))) { const v = d.filter((_, i) => groups[i] === g); spread.set(g, Math.max(...v) - Math.min(...v)); }
    return { name: SETS[set] ?? "", xs, groups, spread };
  });
}
/** How balanced the mark is: the largest mirror difference of the row gaps and of the columns, and how far its centre of
    mass sits from the centre of its ink. */
function balanceOf(): { rows: number; cols: number; dx: number; dy: number } {
  const ys = rowLevels(state.marks), g = ys.slice(1).map((y, k) => y - (ys[k] ?? y));
  const rows = Math.max(0, ...g.map((v, k) => Math.abs(v - (g[g.length - 1 - k] ?? v))));
  const cols = Math.max(0, ...[0, 1].flatMap((set) => { const xs = columnLevels(state.marks, set); return xs.map((x, c) => Math.abs(x + (xs[COLS - 1 - c] ?? x) - 2 * AXIS) / 2); }));
  const live = state.marks.filter((m) => m.alive), cs = live.flatMap(circlesOf);
  if (!cs.length) return { rows, cols, dx: 0, dy: 0 };
  const top = Math.min(...live.map((m) => m.y - m.r)), bottom = Math.max(...live.map((m) => m.y + m.r));
  const cx = cs.reduce((t, [x]) => t + x, 0) / cs.length, cy = cs.reduce((t, [, y]) => t + y, 0) / cs.length;
  return { rows, cols, dx: cx - AXIS, dy: cy - (top + bottom) / 2 };
}
function spacingPanel(): void {
  const gaps = rowGaps(), spread = groupSpread(gaps), val = (g: Gap): number => (state.spacing.edge ? g.edge : g.centre);
  const rows = gaps.map((g) => {
    const sp = g.group ? spread.get(g.group) : undefined, ok = sp ? sp.spread <= EQUAL : true;
    return `<tr data-gap="${g.k}"><th>${g.k + 1}–${g.k + 2}</th><td>${f(val(g))}</td>
<td><select name="gap-group" data-k="${g.k}" aria-label="第 ${g.k + 1}–${g.k + 2} 行间距的组" style="color:${GROUP_COLOURS[g.group] ?? "inherit"}">${GROUP_NAMES.map((n, i) => `<option value="${i}"${i === g.group ? " selected" : ""}>${n}</option>`).join("")}</select></td>
<td class="${sp ? (ok ? "dt-ok" : "dt-off") : ""}">${sp ? (ok ? "＝" : `差 ${f(sp.spread)}`) : ""}</td></tr>`;
  }).join("");
  const cols = columnSets().map((c, set) => {
    const d = c.xs.slice(1).map((x, i) => x - (c.xs[i] ?? x));
    return d.map((v, i) => {
      const g = c.groups[i] ?? 0, sp = g ? c.spread.get(g) ?? 0 : 0, ok = sp <= EQUAL;
      return `<tr data-colgap="${set * 3 + i}"><th>${i === 0 ? c.name : ""} ${i + 1}–${i + 2}</th><td>${f(v)}</td>
<td><select name="col-group" data-k="${set * 3 + i}" aria-label="${c.name} 第 ${i + 1}–${i + 2} 列间距的组" style="color:${GROUP_COLOURS[g] ?? "inherit"}">${GROUP_NAMES.map((n, j) => `<option value="${j}"${j === g ? " selected" : ""}>${n}</option>`).join("")}</select></td>
<td class="${g ? (ok ? "dt-ok" : "dt-off") : ""}">${g ? (ok ? "＝" : `差 ${f(sp)}`) : ""}</td></tr>`;
    }).join("");
  }).join("");
  const bal = balanceOf(), mark = (v: number): string => `<td class="${Math.abs(v) <= EQUAL ? "dt-ok" : "dt-off"}">${Math.abs(v) <= EQUAL ? "＝" : f(v)}</td>`;
  const off = [...spread.values()].filter((e) => e.spread > EQUAL).length;
  $("#dt-spacing").innerHTML = `<table class="dt-gaps"><thead><tr><th>行距</th><th>${state.spacing.edge ? "净距" : "中心距"} u</th><th>组</th><th></th></tr></thead><tbody>${rows}</tbody></table>
<p class="xd-hint">${spread.size ? (off ? `${off} 组还不相等。` : "每一组都已相等。") : "还没有分组。"}同一组的行距应当相等；组按颜色画在点阵右侧。</p>
<table class="dt-gaps"><thead><tr><th>列距</th><th>中心距 u</th><th>组</th><th></th></tr></thead><tbody>${cols}</tbody></table>
<table class="dt-gaps" id="dt-balance"><thead><tr><th colspan="2">均衡 <small>Balance</small></th></tr></thead><tbody>
<tr><th>上下：镜像行距最大差</th>${mark(bal.rows)}</tr><tr><th>上下：重心离墨框中线</th>${mark(bal.dy)}</tr>
<tr><th>左右：镜像列最大差</th>${mark(bal.cols)}</tr><tr><th>左右：重心离中轴</th>${mark(bal.dx)}</tr></tbody></table>`;
}
function spacingGuides(z: number): string[] {
  const out: string[] = [], gaps = rowGaps(), spread = groupSpread(gaps), sw = 2 / z, fs = 24 / Math.sqrt(z);
  if (state.spacing.rows) {
    const x = B.right + 46;
    for (const g of gaps) {
      const colour = GROUP_COLOURS[g.group] ?? "var(--muted)", sp = g.group ? spread.get(g.group) : undefined, ok = sp ? sp.spread <= EQUAL : true;
      const [y0, y1] = state.spacing.edge ? [g.from + (g.centre - g.edge) / 2, g.to - (g.centre - g.edge) / 2] : [g.from, g.to];
      out.push(`<g class="dt-dim" data-gap="${g.k}" pointer-events="none"><path d="M${f(x)} ${f(y0)}V${f(y1)}M${f(x - 10)} ${f(y0)}h20M${f(x - 10)} ${f(y1)}h20" stroke="${colour}" stroke-width="${f(sw * (g.group ? 1.6 : 0.8))}"/>
<text x="${f(x + 14)}" y="${f((y0 + y1) / 2 + fs * 0.35)}" font-size="${f(fs)}" font-family="var(--font-sans)" fill="${colour}" paint-order="stroke" stroke="var(--surface)" stroke-width="${f(5 / Math.sqrt(z))}">${f(state.spacing.edge ? g.edge : g.centre, 1)}${g.group ? ` ${GROUP_NAMES[g.group]}${ok ? "＝" : "≠"}` : ""}</text></g>`);
    }
  }
  if (state.spacing.cols) {
    columnSets().forEach((c, n) => {
      const y = n ? B.bottom + 40 : B.top - 40, d = c.xs.slice(1).map((x, i) => x - (c.xs[i] ?? x));
      c.xs.slice(1).forEach((x1, i) => {
        const x0 = c.xs[i] ?? x1, v = d[i] ?? 0, g = c.groups[i] ?? 0;
        const ok = g ? (c.spread.get(g) ?? 0) <= EQUAL : Math.abs(v - (d[d.length - 1 - i] ?? v)) <= EQUAL;
        const colour = g ? GROUP_COLOURS[g] ?? "var(--muted)" : ok ? "var(--guide-safe)" : "var(--vi-red)";
        out.push(`<g class="dt-dim" pointer-events="none"><path d="M${f(x0)} ${f(y)}H${f(x1)}M${f(x0)} ${f(y - 10)}v20M${f(x1)} ${f(y - 10)}v20" stroke="${colour}" stroke-width="${f(sw)}"/>
<text x="${f((x0 + x1) / 2)}" y="${f(n ? y + fs * 1.1 : y - fs * 0.5)}" text-anchor="middle" font-size="${f(fs)}" font-family="var(--font-sans)" fill="${colour}" paint-order="stroke" stroke="var(--surface)" stroke-width="${f(5 / Math.sqrt(z))}">${f(v, 1)}${g ? ` ${GROUP_NAMES[g]}${ok ? "＝" : "≠"}` : ""}</text></g>`);
      });
    });
  }
  return out;
}

const state: State = {
  marks: fresh("master"), start: "master", reference: "vi", selected: -1, mirror: true, step: 0.5, exaggerate: 20, zoom: 1,
  colorway: "teal", ink: TOKENS["brand-white"], ground: TOKENS["brand-teal"], view: "edit", show: { guides: true, tangents: false, hcenter: true, reference: true, deviation: true, clear: true, labels: false }, layers: { cur: true, ref: true, notes: true },
  grid: 0, customX: [], customY: [], spacing: { rows: true, cols: true, edge: false, groups: [...MIRROR_PAIRS], colGroups: Array<number>(6).fill(0) }, style: "dot", styles: Array<DotStyle | null>(32).fill(null), ring: data.logo.ring, point: data.logo.point,
};
try {
  const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Partial<State> | null;
  if (saved && Array.isArray(saved.marks) && saved.marks.length === 32) Object.assign(state, saved, { selected: -1 });
} catch { /* storage refused: start fresh */ }
if (!state.spacing || !Array.isArray(state.spacing.groups) || state.spacing.groups.length !== 7) state.spacing = { rows: true, cols: true, edge: false, groups: [...MIRROR_PAIRS], colGroups: Array<number>(6).fill(0) };
// the first default (1–2 with 7–8, 3–4 with 6–7) gave way to the mirror pairs the owner chose (2–3 with 6–7)
if (state.spacing.groups.join() === MY_PAIRS.join()) state.spacing.groups = [...MIRROR_PAIRS];
if ((state.start as string) === "old") state.start = "master";
if (!state.layers || typeof state.layers !== "object") state.layers = { cur: true, ref: true, notes: true };
if (!Array.isArray(state.spacing.colGroups) || state.spacing.colGroups.length !== 6) state.spacing.colGroups = Array<number>(6).fill(0);
const save = (): void => { try { localStorage.setItem(STORE, JSON.stringify({ ...state, selected: -1 })); } catch { /* ignore */ } };

let engine: Engine = tsEngine;
const undo: Mark[][] = [], redo: Mark[][] = [];
const commit = (): void => { undo.push(copy(state.marks)); if (undo.length > 200) undo.shift(); redo.length = 0; };

// ---------------- controls ----------------

function seg<T extends string>(name: string, items: [T, string, string?][], value: T, wrap = false): string {
  return `<div class="xd-seg${wrap ? " xd-seg--wrap" : ""}" role="radiogroup">${items.map(([id, zh, en]) =>
    `<label><input type="radio" name="${name}" value="${id}"${id === value ? " checked" : ""}><span>${esc(zh)}${en ? ` <small>${esc(en)}</small>` : ""}</span></label>`).join("")}</div>`;
}
function controls(): string {
  const all = (Object.keys(SOURCE_NAMES) as SourceId[]).map((k): [SourceId, string, string] => [k, SOURCE_NAMES[k][0], SOURCE_NAMES[k][1]]);
  const src = all.filter(([k]) => k !== "old"), refs = OLD ? all : src;
  const checks = ([["guides", "行中线、列线与竖中轴"], ["tangents", "点上下切线"], ["hcenter", `横中线 y = ${(B.top + B.bottom) / 2}`], ["reference", "参照点（虚线圈）"], ["deviation", "偏差箭头"], ["clear", "留白与墨框"], ["labels", "点位编号"]] as const)
    .map(([k, zh]) => `<label class="xd-check"><input type="checkbox" name="show" value="${k}"${state.show[k] ? " checked" : ""}>${zh}</label>`).join("");
  const sec = (id: string, title: string, en: string, open: boolean, body: string): string =>
    `<details class="dt-sec" data-sec="${id}"${open ? " open" : ""}><summary>${title} <small>${en}</small></summary><div class="dt-sec__body">${body}</div></details>`;
  return [
    sec("source", "起点与参照", "Start · Compare", true, `<p class="dt-label">起点 · 复原时回到</p><div class="dt-one">${seg("start", src, state.start, true)}</div>
  <button type="button" class="xd-btn dt-wide" id="b-reset">全部复原 <small>Reset all</small></button>
  <p class="dt-label">参照 · 并排、叠加与偏差对比的「原稿」</p><div class="dt-one">${seg("reference", refs, state.reference, true)}</div>
  ${OLD ? `<p class="xd-hint dt-old">旧版 · 停用：v${OLD.version}（${esc(OLD.adopted)} 采用，${esc(OLD.retired)} 停用），只作参照，不能作起点，不得使用。</p>` : ""}`),
    sec("align", "对齐", "Align", true, `<div class="dt-tools">
    <button type="button" class="xd-btn" id="b-sym">镜像对称 <small>Mirror</small></button>
    <button type="button" class="xd-btn" id="b-rows">行对齐 <small>Rows</small></button>
    <button type="button" class="xd-btn" id="b-cols">列对齐 <small>Columns</small></button>
    <button type="button" class="xd-btn" id="b-snap">取整 <small>Snap</small></button>
  </div>
  <button type="button" class="xd-btn xd-btn--primary dt-wide" id="b-balance">全面均衡 <small>Balance · 左右与上下</small></button>
  <p class="xd-hint">对称以 x = ${AXIS} 为中轴；取整按拖动步长，半径与双点半距取半步。全面均衡：镜像对称、行列对齐，再让上下镜像的行距相等（1–2 与 7–8、2–3 与 6–7、3–4 与 5–6），首末行不动，取整到 0.01 u；结果即「均衡稿」。</p>`),
    sec("edit", "编辑", "Edit", true, `<label class="xd-check"><input type="checkbox" name="mirror"${state.mirror ? " checked" : ""}>镜像联动 <small>Move the mirror partner too</small></label>
  <label class="xd-field">拖动步长 Step (u)<select name="step">${[0, 0.1, 0.5, 1, 5].map((s) => `<option value="${s}"${s === state.step ? " selected" : ""}>${s === 0 ? "自由 Free" : s}</option>`).join("")}</select></label>
  <div class="dt-tools"><button type="button" class="xd-btn" id="b-undo">撤销 <small>Undo</small></button><button type="button" class="xd-btn" id="b-redo">重做 <small>Redo</small></button></div>`),
    sec("spacing", "间距", "Spacing", true, `<div class="xd-stack"><label class="xd-check"><input type="checkbox" name="sp-rows"${state.spacing.rows ? " checked" : ""}>行距参考线（点阵右侧）</label>
  <label class="xd-check"><input type="checkbox" name="sp-cols"${state.spacing.cols ? " checked" : ""}>列距参考线（上方外行，下方中行）</label>
  <label class="xd-check"><input type="checkbox" name="sp-edge"${state.spacing.edge ? " checked" : ""}>量净距（点边到点边），不量中心距</label></div>
  <div id="dt-spacing"></div>
  <div class="dt-tools"><button type="button" class="xd-btn" id="b-pairs-mirror">上下镜像</button><button type="button" class="xd-btn" id="b-pairs-mine">之前的配对</button><button type="button" class="xd-btn" id="b-cols-mirror">列左右配对</button><button type="button" class="xd-btn" id="b-cols-even">列等距</button><button type="button" class="xd-btn" id="b-pairs-none">清除分组</button></div>
  <button type="button" class="xd-btn xd-btn--primary dt-wide" id="b-equalize">按组等距 <small>Equalize · 首末行、最外列不动</small></button>
  <p class="xd-hint">按组等距：同组的间距取平均；不在组里的按原比例分剩下的长度；最上、最下两行与每组最外两列不动，所以墨框不变。可撤销。</p>`),
    sec("show", "显示", "Show", false, `<div class="xd-stack">${checks}</div>
  <label class="xd-field">偏差放大 Deviation × <select name="exaggerate">${[1, 5, 20, 50, 100].map((s) => `<option${s === state.exaggerate ? " selected" : ""}>${s}</option>`).join("")}</select></label>
  <label class="xd-field">网格 Grid (u)<select name="grid">${[0, 10, 25, 50, 100].map((s) => `<option value="${s}"${s === state.grid ? " selected" : ""}>${s === 0 ? "关 Off" : s}</option>`).join("")}</select></label>`),
    sec("guides", "自定参考线", "Your guides", false, `<div class="dt-guide-add"><label class="xd-field">竖线 x (u)<input type="number" id="dt-gx" step="0.01" value="${AXIS}"></label><button type="button" class="xd-btn" id="dt-addx">添加</button></div>
  <div class="dt-guide-add"><label class="xd-field">横线 y (u)<input type="number" id="dt-gy" step="0.01" value="${(B.top + B.bottom) / 2}"></label><button type="button" class="xd-btn" id="dt-addy">添加</button></div>
  <button type="button" class="xd-btn dt-wide" id="dt-from-sel">以所选点位加参考线 <small>From the mark</small></button>
  <ul class="dt-guide-list" id="dt-guide-list"></ul>`),
  ].join("\n");
}

// ---------------- the stage ----------------

const SIDE_GAP = 120;
function viewBox(): string {
  if (state.view === "side") return `${FRAME.x - 60} ${FRAME.y - 150} ${2 * FRAME.w + SIDE_GAP + 120} ${FRAME.h + 230}`;
  const sel = state.marks[state.selected];
  const z = state.zoom, w = (FRAME.w + 160) / z, h = (FRAME.h + 160) / z;
  const cx = z > 1 && sel ? sel.x : FRAME.x + FRAME.w / 2, cy = z > 1 && sel ? sel.y : FRAME.y + FRAME.h / 2;
  return `${f(cx - w / 2)} ${f(cy - h / 2)} ${f(w)} ${f(h)}`;
}

function drawStage(k: Metrics): void {
  const svg = $<SVGSVGElement>("#stage-svg");
  svg.setAttribute("viewBox", viewBox());
  const cw = colours(), ref = SRC[state.reference], side = state.view === "side", overlay = state.view === "overlay";
  const z = side ? 1 : state.zoom, sw = 2 / z;
  const out: string[] = [`<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.w}" height="${FRAME.h}" fill="${cw.bg}"/>`];
  const notes = state.layers.notes;
  if (notes && state.show.clear) {
    const [l, t, r, b] = k.ink;
    out.push(`<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.w}" height="${FRAME.h}" fill="none" stroke="var(--guide-trim)" stroke-width="${sw * 1.5}" stroke-dasharray="${14 / z} ${10 / z}"/>`);
    if (k.circles) out.push(`<rect x="${f(l)}" y="${f(t)}" width="${f(r - l)}" height="${f(b - t)}" fill="none" stroke="var(--guide-safe)" stroke-width="${sw}"/>`);
  }
  if (notes && state.show.guides) {
    out.push(`<path d="M${AXIS} ${FRAME.y}V${FRAME.y + FRAME.h}" stroke="var(--guide-trim)" stroke-width="${sw}" stroke-dasharray="${8 / z} ${6 / z}"/>`);
    const ys = new Set<number>(), xs = new Set<number>();
    state.marks.forEach((m) => { if (m.alive) { ys.add(Math.round(m.y * 100) / 100); circlesOf(m).forEach(([x]) => xs.add(Math.round(x * 100) / 100)); } });
    ys.forEach((y) => out.push(`<path d="M${FRAME.x} ${y}H${FRAME.x + FRAME.w}" stroke="var(--guide-safe)" stroke-width="${sw * 0.6}" opacity=".7"/>`));
    xs.forEach((x) => out.push(`<path d="M${x} ${FRAME.y}V${FRAME.y + FRAME.h}" stroke="var(--guide-safe)" stroke-width="${sw * 0.4}" stroke-dasharray="${2 / z} ${8 / z}" opacity=".7"/>`));
  }
  const wide = (v: number, vertical: boolean, color: string, w: number, dashArr = ""): string => vertical
    ? `<path d="M${f(v, 3)} ${FRAME.y}V${FRAME.y + FRAME.h}" stroke="${color}" stroke-width="${f(w, 3)}"${dashArr ? ` stroke-dasharray="${dashArr}"` : ""} pointer-events="none"/>`
    : `<path d="M${FRAME.x} ${f(v, 3)}H${FRAME.x + FRAME.w}" stroke="${color}" stroke-width="${f(w, 3)}"${dashArr ? ` stroke-dasharray="${dashArr}"` : ""} pointer-events="none"/>`;
  if (notes && state.grid > 0) {
    const g = state.grid;
    for (let x = Math.ceil(FRAME.x / g) * g; x <= FRAME.x + FRAME.w; x += g) out.push(wide(x, true, "var(--line)", sw * (x % (g * 5) === 0 ? 0.8 : 0.4)));
    for (let y = Math.ceil(FRAME.y / g) * g; y <= FRAME.y + FRAME.h; y += g) out.push(wide(y, false, "var(--line)", sw * (y % (g * 5) === 0 ? 0.8 : 0.4)));
  }
  if (notes && state.show.tangents) {
    const ts = new Set<number>();
    state.marks.forEach((m) => { if (m.alive) { ts.add(Math.round((m.y - m.r) * 100) / 100); ts.add(Math.round((m.y + m.r) * 100) / 100); } });
    ts.forEach((y) => out.push(wide(y, false, "var(--guide-safe)", sw * 0.5, `${4 / z} ${4 / z}`)));
  }
  if (notes && state.show.hcenter) out.push(wide((B.top + B.bottom) / 2, false, "var(--guide-trim)", sw, `${8 / z} ${6 / z}`));
  if (notes) {
    state.customX.forEach((x) => out.push(wide(x, true, TOKENS["tool-guide"], sw * 1.2)));
    state.customY.forEach((y) => out.push(wide(y, false, TOKENS["tool-guide"], sw * 1.2)));
    out.push(...spacingGuides(z));
  }
  // overlay: the reference's rows, red and dashed, with its row gaps on the left, against the current ones on the right
  if (overlay && notes && state.layers.ref) {
    const ys = rowLevels(ref), x = B.left - 46, fs = 24 / Math.sqrt(z);
    ys.forEach((y) => out.push(wide(y, false, "var(--vi-red)", sw * 0.8, `${10 / z} ${8 / z}`)));
    ys.slice(1).forEach((y1, i) => {
      const y0 = ys[i] ?? y1;
      out.push(`<g class="dt-dim dt-dim--ref" pointer-events="none"><path d="M${f(x)} ${f(y0)}V${f(y1)}M${f(x - 10)} ${f(y0)}h20M${f(x - 10)} ${f(y1)}h20" stroke="var(--vi-red)" stroke-width="${f(sw)}"/>
<text x="${f(x - 14)}" y="${f((y0 + y1) / 2 + fs * 0.35)}" text-anchor="end" font-size="${f(fs)}" font-family="var(--font-sans)" fill="var(--vi-red)" paint-order="stroke" stroke="var(--surface)" stroke-width="${f(5 / Math.sqrt(z))}">${f(y1 - y0, 1)}</text></g>`);
    });
  }
  if (overlay) {
    // the original underneath, filled in red at half strength; the adjusted dots are drawn over it
    if (state.layers.ref) ref.forEach((m) => circlesOf(m).forEach(([x, y]) => out.push(`<circle cx="${x}" cy="${y}" r="${m.r}" fill="var(--vi-red)" opacity=".5" pointer-events="none"/>`)));
  } else if (notes && state.show.reference && !side) {
    ref.forEach((m) => circlesOf(m).forEach(([x, y]) => out.push(`<circle cx="${x}" cy="${y}" r="${m.r}" fill="none" stroke="var(--vi-red)" stroke-width="${sw}" stroke-dasharray="${4 / z} ${4 / z}"/>`)));
  }
  if (state.layers.cur) state.marks.forEach((m, i) => {
    const sel = i === state.selected;
    if (!m.alive) {
      out.push(`<g data-i="${i}" class="dt-ghost">${circlesOf(m).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(m.r)}" fill="transparent" stroke="${cw.fg}" stroke-width="${sw}" stroke-dasharray="${3 / z} ${5 / z}" opacity=".55"/>`).join("")}</g>`);
      return;
    }
    // a transparent disc keeps a circle or a point easy to pick up
    out.push(`<g data-i="${i}" class="dt-mark${sel ? " is-sel" : ""}"${overlay ? ` opacity=".8"` : ""}>${circlesOf(m).map(([x, y]) => `<circle cx="${f(x, 3)}" cy="${f(y, 3)}" r="${f(m.r, 3)}" fill="transparent"/>${dotSVG(x, y, m.r, styleOf(i), cw.fg, look())}`).join("")}</g>`);
  });
  // the arrows are exaggerated; the overlay shows each move at its true size, so it draws none
  if (notes && state.layers.cur && state.show.deviation && !overlay && !side) {
    const e = state.exaggerate;
    state.marks.forEach((m, i) => {
      const r = ref[i];
      if (!m.alive || !r) return;
      const dx = (m.x - r.x) * e, dy = (m.y - r.y) * e;
      if (Math.hypot(dx, dy) < 0.5) return;
      out.push(`<path d="M${f(r.x)} ${f(r.y)}l${f(dx)} ${f(dy)}" stroke="var(--vi-red)" stroke-width="${sw * 2}" stroke-linecap="round"/><circle cx="${f(r.x + dx)}" cy="${f(r.y + dy)}" r="${5 / z}" fill="var(--vi-red)"/>`);
    });
  }
  const sel = state.marks[state.selected];
  if (sel && notes && state.layers.cur) {
    const cs = circlesOf(sel), x0 = (cs[0]?.[0] ?? sel.x) - sel.r - 10 / z, x1 = (cs[cs.length - 1]?.[0] ?? sel.x) + sel.r + 10 / z;
    out.push(`<rect x="${f(x0)}" y="${f(sel.y - sel.r - 10 / z)}" width="${f(x1 - x0)}" height="${f(2 * sel.r + 20 / z)}" fill="none" stroke="var(--focus)" stroke-width="${sw * 1.5}" pointer-events="none"/>`);
    const p = state.marks[partner(state.selected)];
    if (state.mirror && p && p.alive && partner(state.selected) !== state.selected) {
      out.push(`<path d="M${f(sel.x)} ${f(sel.y)}L${f(p.x)} ${f(p.y)}" stroke="var(--focus)" stroke-width="${sw}" stroke-dasharray="${6 / z} ${6 / z}" pointer-events="none"/>`);
    }
  }
  if (notes && state.show.labels) {
    state.marks.forEach((m, i) => out.push(`<text x="${f(m.x)}" y="${f(m.y - m.r - 10)}" text-anchor="middle" font-size="${30 / Math.sqrt(z)}" fill="var(--guide-safe)" font-family="var(--font-sans)" paint-order="stroke" stroke="var(--surface)" stroke-width="${6 / Math.sqrt(z)}" pointer-events="none">${markId(i)}</text>`));
  }
  if (!side) { svg.innerHTML = out.join(""); return; }

  // side by side: the reference on the left, the adjusted mark (still editable) on the right
  const off = FRAME.w + SIDE_GAP, left: string[] = [`<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.w}" height="${FRAME.h}" fill="${cw.bg}"/>`];
  if (state.layers.ref) ref.forEach((m, i) => left.push(...circlesOf(m).map(([x, y]) => dotSVG(x, y, m.r, styleOf(i), cw.fg, look()))));
  const changed = state.marks.map((m, i) => { const r = ref[i]; return !!r && (!m.alive || Math.abs(m.x - r.x) > 0.005 || Math.abs(m.y - r.y) > 0.005 || Math.abs(m.r - r.r) > 0.005 || Math.abs(m.half - r.half) > 0.005); });
  const rings: string[] = [];
  if (notes) state.marks.forEach((m, i) => { if (changed[i]) circlesOf(m).forEach(([x, y]) => rings.push(`<circle cx="${f(x + off)}" cy="${f(y)}" r="${f(m.r + 9)}" fill="none" stroke="var(--vi-red)" stroke-width="3" pointer-events="none"${m.alive ? "" : ` stroke-dasharray="6 6"`}/>`)); });
  // rows across both: blue at the adjusted heights, red dashed at the original's
  const span = (y: number, color: string, dash = ""): string => `<path d="M${FRAME.x} ${f(y, 3)}H${FRAME.x + off + FRAME.w}" stroke="${color}" stroke-width="1.2"${dash ? ` stroke-dasharray="${dash}"` : ""} pointer-events="none"/>`;
  const rowsNow = [...new Set(state.marks.filter((m) => m.alive).map((m) => Math.round(m.y * 1000) / 1000))];
  const rowsRef = [...new Set(ref.map((m) => Math.round(m.y * 1000) / 1000))];
  const label = (x: number, text: string, sub: string): string => `<text x="${x}" y="${FRAME.y - 70}" font-family="var(--font-serif)" font-weight="700" font-size="56" fill="var(--ink)">${esc(text)}</text><text x="${x}" y="${FRAME.y - 24}" font-family="var(--font-sans)" font-size="30" fill="var(--muted)">${esc(sub)}</text>`;
  const n = changed.filter(Boolean).length;
  svg.innerHTML = [
    ...left,
    `<g transform="translate(${off} 0)">${out.join("")}</g>`,
    ...(notes ? [...rowsRef.map((y) => span(y, "var(--vi-red)", "10 8")), ...rowsNow.map((y) => span(y, "var(--guide-safe)"))] : []),
    ...rings,
    label(FRAME.x, `原稿 · ${SOURCE_NAMES[state.reference][0]}`, SOURCE_NAMES[state.reference][1]),
    label(FRAME.x + off, "调整后", n ? `${n} 个点位改动 · RMS ${f(k.refRms, 3)} u · 最大 ${f(k.refMax, 3)} u` : "与原稿相同"),
  ].join("");
}

// ---------------- the inspector, the metrics and the table ----------------

function inspector(k: Metrics): void {
  const i = state.selected, m = state.marks[i], box = $("#inspector");
  if (!m) { box.innerHTML = `<p class="xd-hint">点选标识里的一个点位来调整。方向键移动 0.5 u，Shift 加方向键移动 5 u，Delete 删除。快捷键：1 2 3 切换视图，F C P 切换实心圆、圆圈、细点。</p>`; return; }
  const r = SRC[state.reference][i], dev = k.deviations[i] ?? [0, 0, 0];
  const num = (name: keyof Mark, label: string, step: number, dis = false): string =>
    `<label class="xd-field">${label}<input type="number" name="m-${name}" step="${step}" value="${f(m[name] as number, 4)}"${dis ? " disabled" : ""}></label>`;
  box.innerHTML = `<div class="dt-ihead"><b>${markId(i)}</b><span>${m.half > 0 ? "双点 Pair" : "单点 Single"} · 第 ${rowOf(i) + 1} 行 · 镜像 ${markId(partner(i))}</span></div>
<div class="dt-fields">${num("x", "x 中心 (u)", 0.1, !m.alive)}${num("y", "y 中心 (u)", 0.1, !m.alive)}${num("r", "半径 r (u)", 0.1, !m.alive)}${num("half", "双点半距 (u)", 0.1, !m.alive)}</div>
<label class="xd-field">样式 Style<select name="m-style">${[["", `跟随整体（${STYLE_NAMES[state.style][0]}）`], ...DOT_STYLES.map((k) => [k, STYLE_NAMES[k][0]])].map(([v, n]) => `<option value="${v}"${(state.styles[i] ?? "") === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>
<p class="dt-dev">对${esc(SOURCE_NAMES[state.reference][0])}：Δx ${f(dev[0])} · Δy ${f(dev[1])} · Δr ${f(dev[2])}${r ? ` <small>参照 ${f(r.x)}, ${f(r.y)}, r ${f(r.r)}</small>` : ""}</p>
<div class="dt-tools">
  ${m.alive ? `<button type="button" class="xd-btn" id="b-del">删除 <small>Delete</small></button>` : `<button type="button" class="xd-btn xd-btn--primary" id="b-restore">恢复 <small>Restore</small></button>`}
  <button type="button" class="xd-btn" id="b-one">还原此点 <small>Reset mark</small></button>
</div>`;
}

const ok = (v: number, tol: number): string => (Math.abs(v) <= tol ? `<span class="dt-ok">${f(v, 3)}</span>` : `<span class="dt-bad">${f(v, 3)}</span>`);
function metricsPanel(k: Metrics): void {
  const [l, t, r, b] = k.ink;
  $("#metrics").innerHTML = [
    ["镜像对称 Mirror x", ok(k.symX, 0.01), `每对点的中点离中轴最远 ${f(k.symX, 3)} u`],
    ["镜像高差 Mirror y", ok(k.symY, 0.01), "同一行左右两侧的高差"],
    ["大小一致 Size", ok(k.symSize, 0.01), "左右半径与双点半距之差"],
    ["行对齐 Rows", ok(k.rowSpread, 0.01), "同一行点位的高差"],
    ["列对齐 Columns", ok(k.colSpread, 0.01), "外四行与中四行各自同列的横向差"],
    ["墨框居中 Centre", ok(k.axisOffset, 0.01), `墨框 ${f(l)}–${f(r)} × ${f(t)}–${f(b)}，宽 ${f(r - l)}，高 ${f(b - t)}`],
    [`对${SOURCE_NAMES[state.reference][0]} RMS`, `<span>${f(k.refRms, 3)}</span>`, `最大 ${f(k.refMax, 3)} u${k.refMaxIndex >= 0 ? `（${markId(k.refMaxIndex)}）` : ""}`],
    ["最小点距 Gap", `<span>${f(k.minGap, 3)}</span>`, k.gapA >= 0 ? `${markId(k.gapA)} 与 ${markId(k.gapB)}` : "—"],
    ["点位 Marks", `<span>${k.alive} / 32</span>`, `${k.circles} 个圆`],
  ].map(([a, v, n]) => `<tr><th scope="row">${a}</th><td>${v}</td><td class="dt-note">${n}</td></tr>`).join("");
  $("#engine").textContent = engine.name;
}

function table(k: Metrics): void {
  $("#marks").innerHTML = state.marks.map((m, i) => {
    const d = k.deviations[i] ?? [0, 0, 0];
    return `<tr data-row="${i}" class="${i === state.selected ? "is-sel" : ""}${m.alive ? "" : " is-off"}"><th scope="row"><button type="button" class="dt-pick" data-pick="${i}">${markId(i)}</button></th>
<td>${f(m.x, 3)}</td><td>${f(m.y, 3)}</td><td>${f(m.r, 3)}</td><td>${m.half ? f(m.half, 3) : "—"}</td><td>${STYLE_NAMES[styleOf(i)][0]}${state.styles[i] ? " *" : ""}</td><td>${m.alive ? f(d[0], 3) : "—"}</td><td>${m.alive ? f(d[1], 3) : "—"}</td>
<td><button type="button" class="dt-toggle" data-toggle="${i}">${m.alive ? "删除" : "恢复"}</button></td></tr>`;
  }).join("");
}

const ICON: Record<DotStyle, string> = {
  dot: `<circle cx="12" cy="12" r="8" fill="currentColor"/>`,
  ring: `<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/>`,
  point: `<circle cx="12" cy="12" r="2.6" fill="currentColor"/>`,
};
/** The toolbar over the stage: view, dot style, colour and zoom, one click each. */
function toolbar(): void {
  const bar = $("#viewmode");
  if (bar.contains(document.activeElement) && document.activeElement?.tagName === "INPUT") return; // keep a picker open
  const views: [State["view"], string, string][] = [["edit", "编辑", "Edit"], ["side", "并排", "Side by side"], ["overlay", "叠加", "Overlay"]];
  const overrides = state.styles.filter(Boolean).length;
  const swatch = (bg: string, fg: string): string => `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="1" y="1" width="26" height="26" rx="3" fill="${bg}" stroke="var(--line)"/><circle cx="14" cy="14" r="6" fill="${fg}"/></svg>`;
  const cw = (Object.keys(COLORWAYS) as Exclude<Colorway, "custom">[]).map((k) =>
    `<button type="button" class="dt-sw" data-cw="${k}" aria-pressed="${state.colorway === k}" title="${COLORWAYS[k].zh}" aria-label="${COLORWAYS[k].zh}">${swatch(COLORWAYS[k].bg, COLORWAYS[k].fg)}</button>`).join("");
  bar.innerHTML = `<div class="dt-grp" role="group" aria-label="视图"><span class="dt-grp__name">视图</span>${views.map(([v, zh, en]) => `<button type="button" class="dt-tb" data-view="${v}" aria-pressed="${state.view === v}" title="${en}">${zh}</button>`).join("")}</div>
<div class="dt-grp" role="group" aria-label="点的样式"><span class="dt-grp__name">样式</span>${DOT_STYLES.map((k) => `<button type="button" class="dt-tb dt-tb--icon" data-style="${k}" aria-pressed="${state.style === k}" title="${STYLE_NAMES[k][1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${STYLE_NAMES[k][0]}</button>`).join("")}
  ${state.style === "ring" ? `<label class="dt-mini">线宽<input type="number" name="ring" min="0.5" max="26" step="0.5" value="${state.ring}"></label>` : ""}
  ${state.style === "point" ? `<label class="dt-mini">半径<input type="number" name="point" min="0.5" max="26" step="0.5" value="${state.point}"></label>` : ""}
  ${overrides ? `<button type="button" class="dt-link" id="b-style-all">${overrides} 个点位单独设样式 · 清除</button>` : ""}</div>
<div class="dt-grp" role="group" aria-label="配色"><span class="dt-grp__name">配色</span>${cw}<button type="button" class="dt-sw" data-cw="custom" aria-pressed="${state.colorway === "custom"}" title="自定 Custom" aria-label="自定配色">${swatch(state.ground, state.ink)}<span>自定</span></button>
  ${state.colorway === "custom" ? `<label class="dt-mini">点<input type="color" name="ink" value="${state.ink}"></label><label class="dt-mini">底<input type="color" name="ground" value="${state.ground}"></label><span class="dt-note">自定配色只作推敲（标识规范 L3）</span>` : ""}</div>
<div class="dt-grp" role="group" aria-label="放大"><span class="dt-grp__name">放大</span><button type="button" class="dt-tb" data-zoom="-1" aria-label="缩小"${state.zoom <= 1 || state.view === "side" ? " disabled" : ""}>−</button><span class="dt-zoom">${state.view === "side" ? 1 : state.zoom}×</span><button type="button" class="dt-tb" data-zoom="1" aria-label="放大"${state.zoom >= 16 || state.view === "side" ? " disabled" : ""}>+</button></div>
<div class="dt-grp" role="group" aria-label="对比"><span class="dt-grp__name">对比</span>${OLD
    ? (state.reference === "old" && state.view === "overlay"
      ? `<button type="button" class="dt-tb" id="b-compare-end" title="End the comparison">结束对比</button>`
      : `<button type="button" class="dt-tb dt-tb--accent" id="b-compare-old" title="The master over the old version, in one view">对比旧版</button>`)
    : sameAs() === "balanced"
    ? `<button type="button" class="dt-tb" id="b-view-master" title="Back to the master">回到现行标准</button>`
    : `<button type="button" class="dt-tb dt-tb--accent" id="b-view-balanced" title="Load 均衡稿 and overlay it on the master">查看均衡稿</button>`}
  ${([["cur", "点阵", "the dots being edited"], ["ref", "参照", "the reference"], ["notes", "标注", "guides, measurements, arrows"]] as const).map(([k, zh, en]) => `<button type="button" class="dt-tb" data-layer="${k}" aria-pressed="${state.layers[k]}" title="显示或隐藏${zh} · ${en}">${zh}</button>`).join("")}</div>
${state.view === "edit" ? "" : `<span class="dt-note">${state.view === "overlay" ? `<b style="color:var(--vi-red)">红</b> = 参照：${esc(SOURCE_NAMES[state.reference][0])}；点 = 当前：${esc(sameAs() ? SOURCE_NAMES[sameAs() as SourceId][0] : "编辑中")}` : `原稿 = 参照：${esc(SOURCE_NAMES[state.reference][0])}`}</span>`}`;
}

function render(): void {
  toolbar();
  const k = engine.metrics(state.marks, SRC[state.reference], AXIS);
  drawStage(k); inspector(k); metricsPanel(k); table(k); spacingPanel();
  $("#dt-guide-list").innerHTML = [...state.customX.map((v, i) => `<li>竖 x ${f(v)}<button type="button" data-gdel="x:${i}" aria-label="删除">×</button></li>`), ...state.customY.map((v, i) => `<li>横 y ${f(v)}<button type="button" data-gdel="y:${i}" aria-label="删除">×</button></li>`)].join("");
  ($("#b-undo") as HTMLButtonElement).disabled = !undo.length;
  ($("#b-redo") as HTMLButtonElement).disabled = !redo.length;
  save();
}

// ---------------- editing ----------------

function setMark(i: number, patch: Partial<Mark>): void {
  const m = state.marks[i];
  if (!m) return;
  Object.assign(m, patch);
  const p = partner(i), pm = state.marks[p];
  if (state.mirror && pm && p !== i && pm.alive && m.alive) {
    if (patch.x !== undefined) pm.x = 2 * AXIS - m.x;
    if (patch.y !== undefined) pm.y = m.y;
    if (patch.r !== undefined) pm.r = m.r;
    if (patch.half !== undefined) pm.half = m.half;
  }
}
const snapTo = (v: number): number => (state.step > 0 ? Math.round(v / state.step) * state.step : v);

function status(msg: string): void {
  const el = $("#status"); el.textContent = msg;
  window.setTimeout(() => { if (el.textContent === msg) el.textContent = ""; }, 4000);
}

function svgPoint(e: PointerEvent): { x: number; y: number } {
  const svg = $<SVGSVGElement>("#stage-svg"), ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  return { x: p.x - (state.view === "side" ? FRAME.w + SIDE_GAP : 0), y: p.y };
}

function exportSVG(): string {
  const c = colours(), bg = c.bgHex, fg = c.fgHex;
  const body = state.marks.flatMap((m, i) => (m.alive ? circlesOf(m).map(([x, y]) => dotSVG(x, y, m.r, styleOf(i), fg, look())) : [])).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}" width="${FRAME.w}" height="${FRAME.h}" role="img" aria-label="西顶 Xiding">\n<title>西顶 Xiding</title>\n<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.w}" height="${FRAME.h}" fill="${bg}"/>\n${body}\n</svg>\n`;
}
function exportJSON(): string {
  return JSON.stringify({ units: "u (mark ink height 1356)", axis: AXIS, startedFrom: state.start, comparedWith: state.reference, source: data.source,
    style: state.style, ring: state.ring, point: state.point,
    marks: state.marks.map((m, i) => ({ id: markId(i), ...m, style: styleOf(i) })) }, null, 2);
}
async function copyText(text: string, what: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); status(`已复制${what}`); }
  catch {
    const ta = $<HTMLTextAreaElement>("#fallback"); ta.hidden = false; ta.value = text; ta.select();
    status("浏览器不允许直接复制：内容已选中，按 Ctrl/⌘ + C 复制");
  }
}
async function saveSVG(): Promise<void> {
  await saveFile(`xiding-dots-${state.colorway}.svg`, new Blob([exportSVG()], { type: "image/svg+xml" }));
}
/** Offer a file to the viewer: through the claude.ai downloads capability, or a plain link elsewhere. */
async function saveFile(name: string, blob: Blob): Promise<void> {
  try {
    const host = (window as unknown as { claude?: { use?: (c: string) => Promise<{ save(o: { filename: string; data: Blob }): Promise<void> } | null> } }).claude;
    if (host?.use) {
      const dl = await host.use("downloads");
      if (!dl) { status("此处不能保存文件"); return; }
      await dl.save({ filename: name, data: blob }); status(`已保存 ${name}`); return;
    }
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000); status(`已保存 ${name}`);
  } catch (e) {
    status(e && typeof e === "object" && "code" in e && String((e as { code: unknown }).code) === "declined" ? "已取消保存" : "保存没有成功：稍后再试");
  }
}

function wire(): void {
  const form = $<HTMLFormElement>("#controls");
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    switch (t.name) {
      case "start": state.start = t.value as SourceId; break;
      case "reference": state.reference = t.value as SourceId; break;
      case "mirror": state.mirror = t.checked; break;
      case "step": state.step = Number(t.value); break;
      case "exaggerate": state.exaggerate = Number(t.value); break;
      case "grid": state.grid = Number(t.value); break;
      case "show": state.show[t.value as keyof State["show"]] = t.checked; break;
      case "sp-rows": state.spacing.rows = t.checked; break;
      case "sp-cols": state.spacing.cols = t.checked; break;
      case "sp-edge": state.spacing.edge = t.checked; break;
      case "gap-group": state.spacing.groups[Number(t.dataset["k"])] = Number(t.value); break;
      case "col-group": state.spacing.colGroups[Number(t.dataset["k"])] = Number(t.value); break;
      default: return;
    }
    render();
  });
  const op = (fn: () => Mark[], msg: string): void => { commit(); state.marks = fn(); render(); status(msg); };
  form.addEventListener("click", (e) => {
    const id = (e.target as Element).closest("button")?.id;
    if (id === "b-reset") op(() => fresh(state.start), `已复原为${SOURCE_NAMES[state.start][0]}`);
    else if (id === "b-sym") op(() => engine.symmetrize(state.marks, AXIS), "已镜像对称");
    else if (id === "b-rows") op(() => engine.alignRows(state.marks), "已行对齐");
    else if (id === "b-cols") op(() => engine.alignColumns(state.marks), "已列对齐");
    else if (id === "b-snap") op(() => engine.snap(state.marks, state.step || 0.5), `已取整到 ${state.step || 0.5} u`);
    else if (id === "b-pairs-mine") { state.spacing.groups = [...MY_PAIRS]; render(); status("分组：1–2 与 7–8，3–4 与 6–7"); }
    else if (id === "b-cols-mirror") { state.spacing.colGroups = [...COL_MIRROR]; render(); status("列分组：左右配对"); }
    else if (id === "b-cols-even") { state.spacing.colGroups = [1, 1, 1, 2, 2, 2]; render(); status("列分组：每组三段等距"); }
    else if (id === "b-balance") op(() => balance(engine, state.marks, AXIS), "已全面均衡：左右、上下对称，重心在墨框中心");
    else if (id === "b-pairs-mirror") { state.spacing.groups = [...MIRROR_PAIRS]; render(); status("分组：上下镜像"); }
    else if (id === "b-pairs-none") { state.spacing.groups = Array<number>(7).fill(0); state.spacing.colGroups = Array<number>(6).fill(0); render(); status("已清除分组"); }
    else if (id === "b-equalize") {
      const rows = state.spacing.groups.some(Boolean), cols = state.spacing.colGroups.some(Boolean);
      if (!rows && !cols) { status("先给要相等的间距分组"); return; }
      op(() => { let ms = state.marks; if (rows) ms = engine.equalizeRows(ms, state.spacing.groups); if (cols) ms = engine.equalizeColumns(ms, state.spacing.colGroups); return ms; }, `已按组等距：${[rows ? "行" : "", cols ? "列" : ""].filter(Boolean).join("与")}，墨框不变`);
    }
    else if (id === "dt-addx" || id === "dt-addy") {
      const v = Number($<HTMLInputElement>(id === "dt-addx" ? "#dt-gx" : "#dt-gy").value);
      if (Number.isFinite(v)) { (id === "dt-addx" ? state.customX : state.customY).push(v); render(); }
    }
    else if (id === "dt-from-sel") {
      const m = state.marks[state.selected];
      if (!m) { status("先选一个点位"); return; }
      const cs = circlesOf(m);
      state.customX.push(...cs.map(([x]) => x), ...cs.flatMap(([x]) => [x - m.r, x + m.r]));
      state.customY.push(m.y, m.y - m.r, m.y + m.r);
      render(); status(`已按 ${markId(state.selected)} 添加参考线`);
    }
    else if ((e.target as Element).closest("[data-gdel]")) {
      const b = (e.target as Element).closest<HTMLElement>("[data-gdel]"), [axis, i] = (b?.dataset["gdel"] ?? "").split(":");
      (axis === "x" ? state.customX : state.customY).splice(Number(i), 1); render();
    }
    else if (id === "b-undo") { const prev = undo.pop(); if (prev) { redo.push(copy(state.marks)); state.marks = prev; render(); } }
    else if (id === "b-redo") { const next = redo.pop(); if (next) { undo.push(copy(state.marks)); state.marks = next; render(); } }
  });

  const insp = $("#inspector");
  insp.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === "m-style" && state.selected >= 0) {
      const v = (t.value || null) as DotStyle | null, p = partner(state.selected);
      state.styles[state.selected] = v;
      if (state.mirror) state.styles[p] = v;
      render(); return;
    }
    const key = t.name.replace(/^m-/, "") as "x" | "y" | "r" | "half", v = Number(t.value);
    if (!Number.isFinite(v) || state.selected < 0) return;
    if ((key === "r" && v <= 0) || (key === "half" && v < 0)) { status("半径须大于 0，双点半距不小于 0"); render(); return; }
    commit(); setMark(state.selected, { [key]: v }); render();
  });
  insp.addEventListener("click", (e) => {
    const id = (e.target as Element).closest("button")?.id, i = state.selected, m = state.marks[i];
    if (!m) return;
    if (id === "b-del") { commit(); m.alive = false; render(); status(`已删除 ${markId(i)}`); }
    else if (id === "b-restore") { commit(); m.alive = true; render(); status(`已恢复 ${markId(i)}`); }
    else if (id === "b-one") { const s = SRC[state.start][i]; if (s) { commit(); state.marks[i] = { ...s }; render(); status(`${markId(i)} 已还原`); } }
  });

  $("#marks").addEventListener("click", (e) => {
    const el = e.target as Element, pick = el.closest<HTMLElement>("[data-pick]"), tog = el.closest<HTMLElement>("[data-toggle]");
    if (pick) { state.selected = Number(pick.dataset["pick"]); render(); }
    if (tog) { const i = Number(tog.dataset["toggle"]), m = state.marks[i]; if (m) { commit(); m.alive = !m.alive; state.selected = i; render(); } }
  });

  // drag on the stage: the svg stays, its content is redrawn
  const svg = $<SVGSVGElement>("#stage-svg");
  let drag: { i: number; from: { x: number; y: number }; start: Mark; moved: boolean } | null = null;
  svg.addEventListener("pointerdown", (e) => {
    const g = (e.target as Element).closest<SVGGElement>("[data-i]");
    if (!g) { state.selected = -1; render(); return; }
    const i = Number(g.dataset["i"]), m = state.marks[i];
    if (!m) return;
    state.selected = i;
    if (m.alive) { drag = { i, from: svgPoint(e), start: { ...m }, moved: false }; svg.setPointerCapture(e.pointerId); }
    render();
  });
  svg.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const p = svgPoint(e), dx = p.x - drag.from.x, dy = p.y - drag.from.y;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 1 / state.zoom) return; commit(); drag.moved = true; }
    setMark(drag.i, { x: snapTo(drag.start.x + dx), y: snapTo(drag.start.y + dy) });
    render();
  });
  const end = (e: PointerEvent): void => { if (drag) { if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId); drag = null; } };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);

  document.addEventListener("keydown", (e) => {
    if (document.body.dataset["tab"] !== "dots") return;
    const tag = (e.target as Element).tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); ($(e.shiftKey ? "#b-redo" : "#b-undo") as HTMLButtonElement).click(); return; }
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      const quick: Record<string, () => void> = {
        "1": () => { state.view = "edit"; }, "2": () => { state.view = "side"; }, "3": () => { state.view = "overlay"; },
        f: () => { state.style = "dot"; }, c: () => { state.style = "ring"; }, p: () => { state.style = "point"; },
      };
      const q = quick[e.key.toLowerCase()];
      if (q) { e.preventDefault(); q(); render(); return; }
    }
    const i = state.selected, m = state.marks[i];
    if (!m) return;
    const d = e.shiftKey ? 5 : 0.5;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
    const mv = moves[e.key];
    if (mv && m.alive) { e.preventDefault(); commit(); setMark(i, { x: m.x + mv[0], y: m.y + mv[1] }); render(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); commit(); m.alive = !m.alive; render(); }
    else if (e.key === "Escape") { state.selected = -1; render(); }
  });

  const bar = $("#viewmode");
  let before: { reference: SourceId; view: State["view"] } | null = null;
  bar.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!b) return;
    const d = b.dataset;
    if (d["view"]) state.view = d["view"] as State["view"];
    else if (d["style"]) state.style = d["style"] as DotStyle;
    else if (d["cw"]) state.colorway = d["cw"] as Colorway;
    else if (d["zoom"]) { const zs = [1, 2, 4, 8, 16], i = zs.indexOf(state.zoom) + Number(d["zoom"]); state.zoom = zs[Math.max(0, Math.min(zs.length - 1, i))] ?? 1; }
    else if (b.id === "b-style-all") { state.styles = Array<DotStyle | null>(32).fill(null); status("全部点位跟随整体样式"); }
    else if (d["layer"]) { const k = d["layer"] as keyof State["layers"]; state.layers[k] = !state.layers[k]; }
    else if (b.id === "b-compare-old") {
      // one click: the master over the old version (停用) in one view; 结束对比 restores the view before
      before = { reference: state.reference, view: state.view };
      commit(); state.marks = fresh("master"); state.reference = "old"; state.view = "overlay"; state.selected = -1;
      state.layers = { cur: true, ref: true, notes: true };
      $("#controls").innerHTML = controls();
      status("现行标准叠在旧版上：红 = 旧版（停用），点 = 现行标准；左侧红字是旧版行距");
    } else if (b.id === "b-compare-end") {
      state.reference = before?.reference ?? "vi"; state.view = before?.view ?? "edit"; before = null;
      if (state.reference === "old") state.reference = "vi";
      $("#controls").innerHTML = controls();
      status("已结束对比");
    }
    else if (b.id === "b-view-balanced") {
      // one click: 均衡稿 as the dots (undoable), over the master in one view; 回到现行标准 restores the view before
      before = { reference: state.reference, view: state.view };
      commit(); state.marks = fresh("balanced"); state.start = "balanced"; state.reference = "master"; state.view = "overlay";
      state.layers = { cur: true, ref: true, notes: true }; state.selected = -1;
      $("#controls").innerHTML = controls();
      status("均衡稿叠在现行标准上：红 = 现行标准，点 = 均衡稿；左侧红字是原行距，右侧是均衡后");
    } else if (b.id === "b-view-master") {
      commit(); state.marks = fresh("master"); state.start = "master"; state.selected = -1;
      state.reference = before?.reference ?? "vi"; state.view = before?.view ?? "edit"; before = null;
      $("#controls").innerHTML = controls();
      status("已回到现行标准");
    }
    else return;
    render();
  });
  bar.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === "ink" || t.name === "ground") { state[t.name] = t.value; render(); }
  });
  bar.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement, v = Number(t.value);
    if ((t.name === "ring" || t.name === "point") && v > 0) { state[t.name] = v; (document.activeElement as HTMLElement | null)?.blur(); render(); }
  });
  $("#b-copy").addEventListener("click", () => { void copyText(exportSVG(), " SVG"); });
  $("#b-save").addEventListener("click", () => { void saveSVG(); });
  $("#b-json").addEventListener("click", () => { void copyText(exportJSON(), "点位 JSON"); });
  const theme = $("#theme");
  theme.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("button[data-theme]");
    if (!b) return;
    const v = b.dataset["theme"] ?? "";
    if (v) document.documentElement.dataset["theme"] = v; else delete document.documentElement.dataset["theme"];
    theme.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
}

function wasmBytes(): Uint8Array {
  if (!data.wasm) return new Uint8Array();
  const bin = atob(data.wasm), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------------- 保存为最新: the shared store ----------------
let latestMaster: LatestMaster | null = null, latestCanvas: LatestCanvas | null = null;
const when = (iso: string): string => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

/** Where a decision on a usage standard goes once the store is connected; until then, and without it, it stays on this device. */
let decide: (u: Record<string, Decision>) => void = () => status("决定只存在这台设备的浏览器里：此处无法连接共享存档");

async function saveBar(canvas: CanvasApi): Promise<void> {
  const bar = $("#save-bar");
  const head = `<span class="dt-save__std">现行标准 v${data.logo.version} · ${esc(data.logo.adopted)}</span>`;
  bar.innerHTML = `${head}<span class="dt-note">正在连接共享存档…</span>`;
  const store: Store | null = await connect();
  let savedName = "";
  const paint = (): void => {
    if (!store) { bar.innerHTML = `${head}<span class="dt-note">此处无法连接共享存档：改动只存在这台设备的浏览器里。</span>`; return; }
    const at = latestMaster ? `最新保存 ${when(latestMaster.savedAt)}${savedName ? ` · ${esc(savedName)}` : ""}` : "尚无保存";
    bar.innerHTML = `${head}<span class="dt-save__at">${at}</span>
<button type="button" class="xd-btn xd-btn--primary" id="b-save-latest"${store.canSave ? "" : " disabled"}>保存为最新 <small>Save latest</small></button>
<button type="button" class="xd-btn" id="b-load-latest"${latestMaster || latestCanvas ? "" : " disabled"}>载入最新 <small>Load latest</small></button>
${store.canSave ? "" : `<span class="dt-note">只有品牌负责人与编辑者能保存</span>`}`;
  };
  paint();
  if (!store) return;
  store.onMaster((m) => {
    latestMaster = m;
    if (m) { SRC.latest = copy(m.marks); void store.nameOf(m.savedBy).then((nm) => { savedName = nm; paint(); }); }
    paint(); render();
  });
  store.onCanvas((c) => { latestCanvas = c; paint(); });
  // the decisions are shared as they are made: everyone who opens the editor sees the owner's latest
  store.onUsage((u) => { if (u) canvas.setUsage(u.decisions); });
  decide = (u) => {
    if (!store.canSave) { status("只有品牌负责人与编辑者能记下决定：这次只存在这台设备"); return; }
    store.saveUsage(u).then(() => status("决定已保存到共享存档"), () => status("决定没有保存成功：稍后再试"));
  };
  bar.addEventListener("click", (e) => {
    const id = (e.target as Element).closest("button")?.id;
    if (id === "b-save-latest") {
      void (async () => {
        try {
          await store.saveMaster({ marks: state.marks, ring: state.ring, point: state.point });
          await store.saveCanvas(canvas.getCombos());
          await store.saveUsage(canvas.getUsage());
          status("已保存为最新：点阵、组合画布与常规用法的决定");
        } catch { status("保存没有成功：稍后再试，或检查你在这个页面上的权限"); }
      })();
    } else if (id === "b-load-latest") {
      if (latestMaster) { commit(); state.marks = copy(latestMaster.marks); state.ring = latestMaster.ring; state.point = latestMaster.point; render(); }
      if (latestCanvas) canvas.setCombos(latestCanvas.combos);
      status("已载入最新保存");
    }
  });
}

async function main(): Promise<void> {
  $("#controls").innerHTML = controls();
  const s = data.source;
  $("#source").innerHTML = `现行标准 v${data.logo.version}（${esc(data.logo.adopted)} 采用），读自唯一来源 <code>design-system/logo.json</code>${OLD ? `；旧版 v${OLD.version} 已停用，只作参照` : ""}。设计原稿：<code>brand/xiding-guangren-vi/brand-assets/logo-lockup-teal.svg</code> 的 32 个点形，按最小二乘套到标准上（每磅 ${f(data.fit.scale, 4)} u，RMS ${f(data.fit.rms, 3)} u）。${s.commit ? ` ${esc(s.repo)} @ <code>${esc(s.commit.slice(0, 7))}</code>（${esc(s.date)}）。` : ""}`;
  wire();
  render();
  const canvas = mountCanvas({ data: { ...data.canvas, bounds: B, clear: PAD }, marks: () => state.marks, styleOf, look, engine: () => engine, status, initialCombos: data.logo.combinations, initialUsage: data.logo.usage, onDecide: (u) => decide(u) });
  void saveBar(canvas);
  const collection = mountCollection({ api: canvas, logo: data.logo, files: data.files, save: saveFile, status });
  const proposals = mountProposals({
    engine: () => engine, master: data.sources.master, old: OLD?.marks ?? null, axis: AXIS, colours, frame: FRAME, save: saveFile, status,
    open: (ms, name) => {
      // a proposal into 点阵, over the master in one view, ready to adjust and save as latest
      commit(); state.marks = ms.map((m) => ({ ...m })); state.reference = "master"; state.view = "overlay"; state.selected = -1;
      state.layers = { cur: true, ref: true, notes: true };
      $("#controls").innerHTML = controls();
      show("dots"); render();
      status(`已在点阵中打开「${name}」：红 = 现行标准。满意就保存为最新`);
    },
  });
  const TABS = ["dots", "canvas", "assets", "proposals"];
  const show = (tab: string): void => {
    document.body.dataset["tab"] = tab;
    $("#view-dots").hidden = tab !== "dots"; $("#view-canvas").hidden = tab !== "canvas"; $("#view-assets").hidden = tab !== "assets"; $("#view-proposals").hidden = tab !== "proposals";
    document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset["tab"] === tab)));
    try { localStorage.setItem("xd-dots-tab", tab); } catch { /* ignore */ }
    if (tab === "canvas") canvas.render();
    if (tab === "assets") collection.render();
    if (tab === "proposals") proposals.render();
  };
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset["tab"] ?? "dots")));
  let first = "dots";
  try { const t = localStorage.getItem("xd-dots-tab") ?? ""; if (TABS.includes(t)) first = t; } catch { /* ignore */ }
  show(first);
  const rust = await rustEngine(wasmBytes());
  if (rust) { engine = rust; render(); if (first === "canvas") canvas.render(); if (first === "assets") collection.render(); if (first === "proposals") proposals.render(); }
}
void main();
