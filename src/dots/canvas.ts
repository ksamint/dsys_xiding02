/* 组合画布 · the combination canvas of 西顶点阵. A combination is an artboard holding elements: the mark (drawn from
   the dot editor's current marks), 西頂 or 西頂廣仁宮 in the VI's own calligraphy outlines, and lines of text. Every
   element is dragged, resized, snapped and aligned against reference lines (参考线): the artboard's edges, centres,
   thirds and margins; each mark's rows, dot tangents, columns, ink box and clear space; the other elements; and
   guides of your own. Snapping runs in the Rust engine (with the TypeScript twin). Combinations are studies: the
   mark has no lockup until the owner adopts one (design-system/logo.md L5). Below the artboard, 品牌手册 · 常规用法
   lists the proposed regular uses (standards.ts) for the owner to adopt, reject or leave pending. */
import { type Combo, type Elem, type Ink, type Kind, elem, uid } from "./combo";
import { type Engine, type Mark, circlesOf } from "./geometry";
import { DECISIONS, type Decision, type Standard, standards } from "./standards";
import { DOT_STYLES, type DotStyle, type Look, STYLE_NAMES, dotSVG } from "./style";
import { TOKENS } from "../shared/tokens";

export interface CanvasData {
  /** The VI lockup's 西頂廣仁宮 outlines (22, 西頂 first) and its Latin name (20), as <path> elements without a fill. */
  calligraphy: string[];
  latin: string[];
  /** The ink box of the lockup's dots, in the same units as its outlines. */
  lockupDots: [number, number, number, number];
  bounds: { left: number; right: number; top: number; bottom: number };
  clear: number;
}
interface Ctx { data: CanvasData; marks: () => Mark[]; styleOf: (i: number) => DotStyle; look: () => Look; engine: () => Engine; status: (msg: string) => void; /** The combinations adopted in design-system/logo.json. */ initialCombos: unknown[];
  /** The decisions on the usage standards recorded in design-system/logo.json, and where a new decision goes. */
  initialUsage: Record<string, Decision>; onDecide: (usage: Record<string, Decision>) => void }

interface Guides { artboard: boolean; thirds: boolean; margins: boolean; rows: boolean; tangents: boolean; columns: boolean; inkbox: boolean; clear: boolean; elements: boolean; custom: boolean; snap: boolean }
interface CanvasState { combos: Combo[]; current: number; selected: string; guides: Guides; customX: number[]; customY: number[]; usage: Record<string, Decision> }

const INK_NAMES: Record<Ink, string> = { teal: "庙青", vi: "廣仁宮青 VI", black: "黑", white: "白" };
const INK_TOKENS: Record<Ink, string> = { teal: "--brand-teal", vi: "--vi-teal", black: "--brand-black", white: "--brand-white" };
const BOARDS: [string, number, number][] = [["1:1 方形", 1200, 1200], ["16:9 横幅", 1920, 1080], ["名片 90×54", 1800, 1080], ["A4 竖", 2100, 2970], ["3:1 横条", 1800, 600]];
const STORE = "xd-canvas-v2";
const f = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d);
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function blank(name: string, w = 1200, h = 1200): Combo {
  return { id: uid(), name, w, h, ground: "teal", elems: [elem("mark", w * 0.18, h * 0.25, h * 0.5, "white")] };
}

const isCombo = (v: unknown): v is Combo => {
  const c = v as Partial<Combo> | null;
  return !!c && typeof c.id === "string" && typeof c.name === "string" && typeof c.w === "number" && typeof c.h === "number" && Array.isArray(c.elems);
};

export interface CanvasApi {
  render(): void; getCombos(): Combo[]; setCombos(c: unknown[]): void; getUsage(): Record<string, Decision>; setUsage(u: Record<string, Decision>): void;
  /** For the collection: the proposed standards, a combination as a file, and the inks' names. */
  standards: Standard[]; svgOf(c: Combo, field?: boolean): { svg: string; w: number; h: number; tall: number }; inkName(i: Ink): string;
}
export function mountCanvas(ctx: Ctx): CanvasApi {
  const $ = <T extends Element = HTMLElement>(sel: string): T => { const el = document.querySelector<T>(sel); if (!el) throw new Error(`missing ${sel}`); return el; };
  // the inks are the design system's tokens, read from the page
  const root = getComputedStyle(document.documentElement);
  const HEX = Object.fromEntries((Object.keys(INK_TOKENS) as Ink[]).map((k) => [k, root.getPropertyValue(INK_TOKENS[k]).trim() || "currentColor"])) as Record<Ink, string>;
  const st: CanvasState = {
    combos: [blank("组合 1")], current: 0, selected: "",
    guides: { artboard: true, thirds: false, margins: false, rows: true, tangents: true, columns: false, inkbox: true, clear: false, elements: true, custom: true, snap: true },
    customX: [], customY: [], usage: { ...ctx.initialUsage },
  };
  const adopted = ctx.initialCombos.filter(isCombo);
  if (adopted.length) st.combos = JSON.parse(JSON.stringify(adopted)) as Combo[];
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Partial<CanvasState> | null;
    if (saved && Array.isArray(saved.combos) && saved.combos.length) Object.assign(st, saved, { selected: "", usage: { ...ctx.initialUsage, ...(saved.usage ?? {}) } });
  } catch { /* storage refused */ }
  const save = (): void => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* ignore */ } };
  const undo: string[] = [];
  const commit = (): void => { undo.push(JSON.stringify(st.combos)); if (undo.length > 100) undo.shift(); };
  const combo = (): Combo => st.combos[st.current] ?? (st.combos[0] as Combo);
  const sel = (): Elem | undefined => combo().elems.find((e) => e.id === st.selected);
  let active: { x: number | null; y: number | null } = { x: null, y: null };

  // ---------------- geometry of elements ----------------
  const B = ctx.data.bounds, MW = B.right - B.left, MH = B.bottom - B.top;
  /** The ink boxes of 西頂 (the first four outlines) and of the whole name, measured once in the page. */
  const inkBox = (paths: string[]): [number, number, number, number] => {
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    probe.setAttribute("style", "position:absolute;left:-9999px;top:0;width:400px;height:100px");
    probe.innerHTML = `<g>${paths.join("")}</g>`;
    document.body.append(probe);
    const b = (probe.firstElementChild as SVGGElement).getBBox();
    probe.remove();
    return [b.x, b.y, b.x + b.width, b.y + b.height];
  };
  const xidingBox = inkBox(ctx.data.calligraphy.slice(0, 4)), fullBox = inkBox(ctx.data.calligraphy), latinBox = inkBox(ctx.data.latin);
  const outline = (k: Kind): { box: [number, number, number, number]; paths: string[] } => k === "xiding" ? { box: xidingBox, paths: ctx.data.calligraphy.slice(0, 4) }
    : k === "latin" ? { box: latinBox, paths: ctx.data.latin } : { box: fullBox, paths: ctx.data.calligraphy };
  const aspect = (e: Elem): number => {
    const b = outline(e.kind).box;
    return e.kind === "mark" ? MW / MH : e.kind === "text" ? 0 : (b[2] - b[0]) / (b[3] - b[1]);
  };
  const STDS: Standard[] = standards({ dots: ctx.data.lockupDots, name: fullBox, latin: latinBox, markW: MW, markH: MH, clear: ctx.data.clear });
  const measured = new Map<string, [number, number, number, number]>();
  const boxOf = (e: Elem): [number, number, number, number] => {
    if (e.kind === "text") return measured.get(e.id) ?? [e.x, e.y, e.x + e.h * Math.max(1, e.text.length), e.y + e.h];
    return [e.x, e.y, e.x + e.h * aspect(e), e.y + e.h];
  };
  /** The mark element's dots in artboard units: centres and radius. */
  const markDots = (e: Elem): { x: number; y: number; r: number; style: DotStyle }[] => {
    const k = e.h / MH;
    const fixed = e.style && e.style !== "dots" ? e.style : null;
    return ctx.marks().flatMap((m, i) => (m.alive ? circlesOf(m).map(([cx, cy]) => ({ x: e.x + (cx - B.left) * k, y: e.y + (cy - B.top) * k, r: m.r * k, style: fixed ?? ctx.styleOf(i) })) : []));
  };

  function draw(e: Elem): string {
    const fill = HEX[e.ink];
    if (e.kind === "mark") return markDots(e).map((d) => dotSVG(d.x, d.y, d.r, d.style, fill, ctx.look())).join("");
    if (e.kind === "text") {
      const fam = e.font === "serif" ? "'Noto Serif SC', 'Songti SC', serif" : "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif";
      return `<text x="${f(e.x)}" y="${f(e.y + e.h * 0.86)}" font-family="${esc(fam)}" font-size="${f(e.h)}" font-weight="${e.weight}" letter-spacing="${e.tracking}em" fill="${fill}">${esc(e.text)}</text>`;
    }
    const { box: b, paths } = outline(e.kind);
    const w = e.h * aspect(e);
    return `<svg x="${f(e.x)}" y="${f(e.y)}" width="${f(w)}" height="${f(e.h)}" viewBox="${b[0]} ${b[1]} ${f(b[2] - b[0], 4)} ${f(b[3] - b[1], 4)}" overflow="visible"><g fill="${fill}">${paths.join("")}</g></svg>`;
  }

  // ---------------- reference lines ----------------
  function guideLines(exclude: string): { xs: number[]; ys: number[]; marks: { xs: number[]; ys: number[] } } {
    const c = combo(), g = st.guides, xs: number[] = [], ys: number[] = [];
    if (g.artboard) { xs.push(0, c.w / 2, c.w); ys.push(0, c.h / 2, c.h); }
    if (g.thirds) { xs.push(c.w / 3, (2 * c.w) / 3); ys.push(c.h / 3, (2 * c.h) / 3); }
    if (g.margins) { const m = Math.min(c.w, c.h) * 0.1; xs.push(m, c.w - m); ys.push(m, c.h - m); }
    if (g.custom) { xs.push(...st.customX); ys.push(...st.customY); }
    const mx: number[] = [], my: number[] = [];
    for (const e of c.elems) {
      if (e.id === exclude) continue;
      const [l, t, r, b] = boxOf(e);
      if (g.elements) { xs.push(l, (l + r) / 2, r); ys.push(t, (t + b) / 2, b); }
      if (e.kind !== "mark") continue;
      const dots = markDots(e), k = e.h / MH;
      const rowYs = [...new Set(dots.map((d) => Math.round(d.y * 1000) / 1000))];
      if (g.rows) my.push(...rowYs);
      if (g.tangents) { const r = dots[0]?.r ?? 0; for (const y of rowYs) my.push(y - r, y + r); }
      if (g.columns) mx.push(...new Set(dots.map((d) => Math.round(d.x * 1000) / 1000)));
      if (g.inkbox) { mx.push(l, (l + r) / 2, r); my.push(t, (t + b) / 2, b); }
      if (g.clear) { const p = ctx.data.clear * k; mx.push(l - p, r + p); my.push(t - p, b + p); }
    }
    return { xs: [...xs, ...mx], ys: [...ys, ...my], marks: { xs: mx, ys: my } };
  }

  // ---------------- drawing ----------------
  function render(): void {
    const c = combo(), svg = $<SVGSVGElement>("#cv-svg"), pad = Math.max(c.w, c.h) * 0.06;
    svg.setAttribute("viewBox", `${f(-pad)} ${f(-pad)} ${f(c.w + 2 * pad)} ${f(c.h + 2 * pad)}`);
    const sw = Math.max(c.w, c.h) / 900;
    const out: string[] = [`<rect x="0" y="0" width="${c.w}" height="${c.h}" fill="${HEX[c.ground]}"/>`];
    const gl = guideLines("");
    const line = (v: number, vertical: boolean, color: string, w = sw, dash = ""): string => vertical
      ? `<path d="M${f(v, 3)} ${f(-pad)}V${f(c.h + pad)}" stroke="${color}" stroke-width="${f(w, 3)}"${dash ? ` stroke-dasharray="${dash}"` : ""} pointer-events="none"/>`
      : `<path d="M${f(-pad)} ${f(v, 3)}H${f(c.w + pad)}" stroke="${color}" stroke-width="${f(w, 3)}"${dash ? ` stroke-dasharray="${dash}"` : ""} pointer-events="none"/>`;
    const dash = `${f(sw * 6)} ${f(sw * 5)}`;
    const board: [number[], number[]] = [[], []];
    if (st.guides.artboard) { board[0].push(c.w / 2); board[1].push(c.h / 2); }
    if (st.guides.thirds) { board[0].push(c.w / 3, (2 * c.w) / 3); board[1].push(c.h / 3, (2 * c.h) / 3); }
    if (st.guides.margins) { const m = Math.min(c.w, c.h) * 0.1; board[0].push(m, c.w - m); board[1].push(m, c.h - m); }
    out.push(...board[0].map((x) => line(x, true, "var(--guide-trim)", sw, dash)), ...board[1].map((y) => line(y, false, "var(--guide-trim)", sw, dash)));
    out.push(...gl.marks.xs.map((x) => line(x, true, "var(--guide-safe)", sw * 0.7)), ...gl.marks.ys.map((y) => line(y, false, "var(--guide-safe)", sw * 0.7)));
    if (st.guides.custom) out.push(...st.customX.map((x) => line(x, true, TOKENS["tool-guide"], sw)), ...st.customY.map((y) => line(y, false, TOKENS["tool-guide"], sw)));
    for (const e of c.elems) out.push(`<g data-e="${e.id}" class="cv-el">${draw(e)}</g>`);
    out.push(`<rect x="0" y="0" width="${c.w}" height="${c.h}" fill="none" stroke="var(--line)" stroke-width="${f(sw)}" pointer-events="none"/>`);
    svg.innerHTML = out.join("");
    // measure text, then draw the selection and the active snap lines on top
    for (const e of c.elems) {
      if (e.kind !== "text") continue;
      const g = svg.querySelector<SVGGraphicsElement>(`[data-e="${e.id}"]`);
      if (g) { const b = g.getBBox(); measured.set(e.id, [b.x, b.y, b.x + b.width, b.y + b.height]); }
    }
    // a hit area over each element, so a gap between strokes or dots still picks it up
    const extra: string[] = c.elems.map((e) => { const [l, t, r, b] = boxOf(e); return `<rect data-e="${e.id}" class="cv-el" x="${f(l)}" y="${f(t)}" width="${f(r - l)}" height="${f(b - t)}" fill="transparent"/>`; });
    const s = sel();
    if (s) {
      const [l, t, r, b] = boxOf(s), hs = sw * 9;
      extra.push(`<rect x="${f(l)}" y="${f(t)}" width="${f(r - l)}" height="${f(b - t)}" fill="none" stroke="var(--focus)" stroke-width="${f(sw * 1.5)}" pointer-events="none"/>`);
      extra.push(`<rect data-handle="1" x="${f(r - hs / 2)}" y="${f(b - hs / 2)}" width="${f(hs)}" height="${f(hs)}" fill="var(--surface)" stroke="var(--focus)" stroke-width="${f(sw * 1.5)}" class="cv-handle"/>`);
    }
    if (active.x !== null) extra.push(line(active.x, true, TOKENS["guide-trim"], sw * 2));
    if (active.y !== null) extra.push(line(active.y, false, TOKENS["guide-trim"], sw * 2));
    svg.insertAdjacentHTML("beforeend", extra.join(""));
    panel();
    book();
    save();
  }

  // ---------------- the panels ----------------
  function panel(): void {
    const c = combo(), s = sel();
    $("#cv-combos").innerHTML = st.combos.map((k, i) => `<li class="${i === st.current ? "is-on" : ""}"><button type="button" data-combo="${i}">${esc(k.name)}</button><small>${k.w} × ${k.h} · ${k.elems.length} 个元素</small></li>`).join("");
    $<HTMLInputElement>("#cv-name").value = c.name;
    const size = `${c.w}x${c.h}`, boards = BOARDS.some(([, w, h]) => `${w}x${h}` === size) ? BOARDS : [...BOARDS, ["按规范", c.w, c.h] as [string, number, number]];
    $("#cv-board").innerHTML = boards.map(([n, w, h]) => `<option value="${w}x${h}">${n} · ${w} × ${h}</option>`).join("");
    $<HTMLSelectElement>("#cv-board").value = size;
    $<HTMLSelectElement>("#cv-ground").value = c.ground;
    $("#cv-guide-list").innerHTML = [...st.customX.map((v, i) => `<li>竖 x ${f(v)}<button type="button" data-delx="${i}" aria-label="删除">×</button></li>`), ...st.customY.map((v, i) => `<li>横 y ${f(v)}<button type="button" data-dely="${i}" aria-label="删除">×</button></li>`)].join("") || "<li class=\"xd-hint\">尚无自定参考线</li>";
    const box = $("#cv-inspector");
    if (!s) { box.innerHTML = `<p class="xd-hint">点选画板上的元素来调整；拖动移动，拖右下角方块缩放。方向键移动 1，Shift 加方向键移动 10，Delete 删除。</p>`; return; }
    const [l, t, r, b] = boxOf(s);
    const num = (name: string, label: string, v: number, step = 1): string => `<label class="xd-field">${label}<input type="number" name="${name}" step="${step}" value="${f(v)}"></label>`;
    box.innerHTML = `<div class="dt-ihead"><b>${{ mark: "标识", xiding: "西頂 · 书法", full: "西頂廣仁宮 · 书法", latin: "英文名 · 原稿", text: "文字" }[s.kind]}</b><span>${f(r - l)} × ${f(b - t)} · 左上 ${f(l)}, ${f(t)}</span></div>
<div class="dt-fields">${num("x", "x", s.x)}${num("y", "y", s.y)}${num("h", s.kind === "text" ? "字号" : "高", s.h)}
${s.kind === "mark" ? `<label class="xd-field">点的样式<select name="style">${[["dots", "跟随点阵"], ...DOT_STYLES.map((k) => [k, STYLE_NAMES[k][0]])].map(([v, n]) => `<option value="${v}"${(s.style ?? "dots") === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}
<label class="xd-field">颜色<select name="ink">${(Object.keys(HEX) as Ink[]).map((k) => `<option value="${k}"${k === s.ink ? " selected" : ""}>${INK_NAMES[k]}</option>`).join("")}</select></label></div>
${s.kind === "text" ? `<label class="xd-field">文字<input type="text" name="text" value="${esc(s.text)}"></label>
<div class="dt-fields"><label class="xd-field">字体<select name="font"><option value="serif"${s.font === "serif" ? " selected" : ""}>宋体 Noto Serif SC</option><option value="sans"${s.font === "sans" ? " selected" : ""}>Instrument Sans</option></select></label>
<label class="xd-field">字重<select name="weight">${[400, 500, 600, 700].map((w) => `<option${w === s.weight ? " selected" : ""}>${w}</option>`).join("")}</select></label>
${num("tracking", "字距 em", s.tracking, 0.01)}</div>` : ""}
<div class="dt-tools"><button type="button" class="xd-btn" id="cv-center-x">水平居中</button><button type="button" class="xd-btn" id="cv-center-y">垂直居中</button>
<button type="button" class="xd-btn" id="cv-guides-from">以此加参考线</button><button type="button" class="xd-btn" id="cv-dup">复制</button>
<button type="button" class="xd-btn" id="cv-front">移到最前</button><button type="button" class="xd-btn" id="cv-del">删除</button></div>`;
  }

  // ---------------- 品牌手册 · 常规用法: the proposed standards and the owner's decisions ----------------
  function thumb(c: Combo): string {
    return `<svg viewBox="0 0 ${c.w} ${c.h}" role="img" aria-label="${esc(c.name)}"><rect width="${c.w}" height="${c.h}" fill="${HEX[c.ground]}"/>${c.elems.map(draw).join("")}</svg>`;
  }
  /** The proportions of a combination as it now stands, in H, the height of its mark. */
  function describe(c: Combo): string {
    const m = c.elems.find((e) => e.kind === "mark"), n = c.elems.find((e) => e.kind === "full");
    if (!m || !n) return "";
    const [ml, mt, mr, mb] = boxOf(m), [nl, nt, nr, nb] = boxOf(n), H = m.h;
    const size = `书法高 ${f((nb - nt) / H)}H、宽 ${f((nr - nl) / H)}H`;
    if (nt >= mb - 1e-6) {
      const off = ((nl + nr) / 2 - (ml + mr) / 2) / H;
      return `当前版本：${size}，在点阵下方 ${f((nt - mb) / H)}H，${Math.abs(off) < 0.005 ? "居中对齐点阵中轴" : `中心偏离点阵中轴 ${f(off, 3)}H`}`;
    }
    const off = ((nt + nb) / 2 - (mt + mb) / 2) / H;
    return `当前版本：${size}，在点阵右侧 ${f((nl - mr) / H)}H，${Math.abs(off) < 0.005 ? "中线对齐点阵中线" : `中线偏离点阵中线 ${f(off, 3)}H`}`;
  }
  const minLine = (c: Combo): string => { const t = svgOf(c).tall; return t > 1.001 ? `当前版本最小：点阵 9.5 mm / 24 px 高时，整体高 ${f(9.5 * t, 1)} mm / ${Math.ceil(24 * t)} px（L4.3）` : ""; };
  /** A combination as a file: cropped to its ink plus the mark's clear space (L4.1, L4.2), with or without its field. */
  function svgOf(c: Combo, field = true): { svg: string; w: number; h: number; tall: number } {
    const m = c.elems.find((e) => e.kind === "mark"), pad = m ? (ctx.data.clear * m.h) / MH : 0;
    const boxes = c.elems.map(boxOf);
    const l = Math.min(...boxes.map((b) => b[0])) - pad, t = Math.min(...boxes.map((b) => b[1])) - pad;
    const w = Math.max(...boxes.map((b) => b[2])) + pad - l, h = Math.max(...boxes.map((b) => b[3])) + pad - t;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(l)} ${f(t)} ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}">\n<title>${esc(c.name)}</title>\n${field ? `<rect x="${f(l)}" y="${f(t)}" width="${f(w)}" height="${f(h)}" fill="${HEX[c.ground]}"/>\n` : ""}${c.elems.map(draw).join("\n")}\n</svg>\n`;
    // tall: the ink's height in mark heights, so its smallest size follows the mark's own (L4.3)
    return { svg, w, h, tall: m ? (h - 2 * pad) / m.h : 1 };
  }
  function book(): void {
    const mine = (id: string): Combo | undefined => st.combos.find((k) => k.std === id);
    $("#cv-book").innerHTML = `<header class="cv-book__head"><h2>品牌手册 · 常规用法 <small>Brand book · regular usage</small></h2>
<p class="xd-hint">建议的标识常规用法，由你决定：采用、不采用或待定。「在画板打开」可以细调；保存为最新会一并保存决定与调整后的组合，由代理收入 <code>design-system/logo.json</code> 和标识规范（L5.4）。</p></header>
<ol class="cv-book__list">${STDS.map((d, i) => {
      const now = st.usage[d.id] ?? "pending", c = mine(d.id) ?? d.build();
      return `<li class="cv-std" data-std="${d.id}" data-decision="${now}">
<div class="cv-std__art${c.w / c.h > 1.6 ? " cv-std__art--wide" : ""}">${thumb(c)}</div>
<div class="cv-std__body"><h3><span class="cv-std__no">${i + 1}</span>${esc(d.name)} <small>${esc(d.en)}</small></h3>
<p class="cv-std__rec cv-std__rec--${d.recommend}">${d.recommend === "adopt" ? "建议采用" : "建议先试用再定"}</p>
<p>${esc(d.why)}</p><p><b>用于</b> ${esc(d.scope)}</p>
<ul class="cv-std__spec">${[...d.spec, describe(c), minLine(c)].filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<div class="cv-std__act"><div class="dt-grp" role="group" aria-label="决定">${DECISIONS.map(([v, n]) => `<button type="button" class="dt-tb" data-decide="${v}" aria-pressed="${now === v}">${n}</button>`).join("")}</div>
<button type="button" class="xd-btn" data-open-std="${d.id}">${mine(d.id) ? "到画板调整" : "在画板打开"}</button></div></div></li>`;
    }).join("")}</ol>`;
  }
  $("#cv-book").addEventListener("click", (ev) => {
    const b = (ev.target as Element).closest<HTMLButtonElement>("button"), card = b?.closest<HTMLElement>("[data-std]");
    const id = card?.dataset["std"];
    if (!b || !id) return;
    const decide = b.dataset["decide"] as Decision | undefined;
    if (decide) {
      st.usage[id] = decide;
      ctx.onDecide({ ...st.usage });
      document.dispatchEvent(new CustomEvent("xd-usage"));
      ctx.status(`「${STDS.find((d) => d.id === id)?.name ?? id}」：${DECISIONS.find(([v]) => v === decide)?.[1] ?? decide}`);
      save(); book(); return;
    }
    if (b.dataset["openStd"]) {
      const at = st.combos.findIndex((k) => k.std === id), d = STDS.find((q) => q.id === id);
      if (at >= 0) st.current = at;
      else if (d) { commit(); st.combos.push(d.build()); st.current = st.combos.length - 1; }
      st.selected = "";
      render();
      $("#cv-svg").scrollIntoView({ block: "nearest" });
    }
  });

  // ---------------- editing ----------------
  const svg = $<SVGSVGElement>("#cv-svg");
  const pt = (e: PointerEvent): { x: number; y: number } => {
    const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y };
  };
  let drag: { id: string; from: { x: number; y: number }; x: number; y: number; h: number; box: [number, number, number, number]; resize: boolean; moved: boolean } | null = null;
  svg.addEventListener("pointerdown", (ev) => {
    const target = ev.target as Element, s = sel();
    if (target.closest("[data-handle]") && s) {
      drag = { id: s.id, from: pt(ev), x: s.x, y: s.y, h: s.h, box: boxOf(s), resize: true, moved: false };
      svg.setPointerCapture(ev.pointerId); return;
    }
    const g = target.closest<SVGGElement>("[data-e]");
    if (!g) { st.selected = ""; active = { x: null, y: null }; render(); return; }
    const e = combo().elems.find((q) => q.id === g.dataset["e"]);
    if (!e) return;
    st.selected = e.id;
    drag = { id: e.id, from: pt(ev), x: e.x, y: e.y, h: e.h, box: boxOf(e), resize: false, moved: false };
    svg.setPointerCapture(ev.pointerId);
    render();
  });
  svg.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const e = combo().elems.find((q) => q.id === drag?.id);
    if (!e) return;
    const p = pt(ev), dx = p.x - drag.from.x, dy = p.y - drag.from.y, c = combo();
    if (!drag.moved) { if (Math.hypot(dx, dy) < Math.max(c.w, c.h) / 600) return; commit(); drag.moved = true; }
    const thr = Math.max(c.w, c.h) / 150;
    if (drag.resize) {
      // scale from the top-left corner; with snapping on, the bottom edge lands on the nearest horizontal guide
      const t = drag.box[1], b = drag.box[3], r = drag.box[2];
      let bottom = b + dy;
      active = { x: null, y: null };
      if (st.guides.snap) {
        const s = ctx.engine().snapBox([r, bottom, r, bottom], [], guideLines(e.id).ys, thr);
        if (s.y) { bottom += s.y.delta; active.y = s.y.guide; }
      }
      e.h = drag.h * Math.max(0.05, (bottom - t) / (b - t));
    } else {
      e.x = drag.x + dx; e.y = drag.y + dy;
      if (st.guides.snap) {
        const [l, t, r, b] = drag.box, box: [number, number, number, number] = [l + dx, t + dy, r + dx, b + dy];
        const g = guideLines(e.id), s = ctx.engine().snapBox(box, g.xs, g.ys, thr);
        if (s.x) e.x += s.x.delta;
        if (s.y) e.y += s.y.delta;
        active = { x: s.x ? s.x.guide : null, y: s.y ? s.y.guide : null };
      }
    }
    render();
  });
  const end = (ev: PointerEvent): void => { if (drag) { if (svg.hasPointerCapture(ev.pointerId)) svg.releasePointerCapture(ev.pointerId); drag = null; active = { x: null, y: null }; render(); } };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);

  const side = $("#view-canvas");
  side.addEventListener("submit", (ev) => ev.preventDefault());
  side.addEventListener("change", (ev) => {
    const t = ev.target as HTMLInputElement, c = combo(), s = sel();
    if (t.name === "guide") { st.guides[t.value as keyof Guides] = t.checked; render(); return; }
    if (t.id === "cv-name") { c.name = t.value.trim() || c.name; render(); return; }
    if (t.id === "cv-board") { commit(); const [w, h] = t.value.split("x").map(Number); c.w = w ?? c.w; c.h = h ?? c.h; render(); return; }
    if (t.id === "cv-ground") { commit(); c.ground = t.value as Ink; render(); return; }
    if (!s) return;
    commit();
    if (t.name === "x" || t.name === "y" || t.name === "h" || t.name === "tracking") { const v = Number(t.value); if (Number.isFinite(v) && (t.name !== "h" || v > 0)) s[t.name] = v; }
    else if (t.name === "ink") s.ink = t.value as Ink;
    else if (t.name === "style") s.style = t.value as DotStyle | "dots";
    else if (t.name === "text") s.text = t.value;
    else if (t.name === "font") s.font = t.value as "serif" | "sans";
    else if (t.name === "weight") s.weight = Number(t.value);
    render();
  });
  side.addEventListener("click", (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>("button");
    if (!el) return;
    const c = combo(), s = sel();
    const k = el.dataset["combo"], dx = el.dataset["delx"], dy = el.dataset["dely"], add = el.dataset["add"];
    if (k !== undefined) { st.current = Number(k); st.selected = ""; render(); return; }
    if (dx !== undefined) { st.customX.splice(Number(dx), 1); render(); return; }
    if (dy !== undefined) { st.customY.splice(Number(dy), 1); render(); return; }
    if (add) {
      commit();
      const h = Math.min(c.w, c.h);
      const ink: Ink = c.ground === "white" ? "black" : "white";
      const e = add === "mark" ? elem("mark", c.w * 0.18, c.h * 0.25, h * 0.5, c.ground === "white" ? "teal" : "white")
        : add === "xiding" ? elem("xiding", c.w * 0.5, c.h * 0.36, h * 0.12, ink)
        : add === "full" ? elem("full", c.w * 0.18, c.h * 0.82, h * 0.07, ink)
        : add === "latin" ? elem("latin", c.w * 0.18, c.h * 0.9, h * 0.03, ink)
        : elem("text", c.w * 0.5, c.h * 0.56, h * 0.035, ink, "XIDING");
      if (e.kind === "text") { e.font = "sans"; e.weight = 500; e.tracking = 0.42; }
      c.elems.push(e); st.selected = e.id; render(); return;
    }
    switch (el.id) {
      case "cv-new": st.combos.push(blank(`组合 ${st.combos.length + 1}`)); st.current = st.combos.length - 1; st.selected = ""; break;
      case "cv-copy": { const n: Combo = JSON.parse(JSON.stringify(c)) as Combo; n.id = uid(); n.name = `${c.name} 副本`; n.elems.forEach((e) => { e.id = uid(); }); st.combos.splice(st.current + 1, 0, n); st.current++; break; }
      case "cv-remove": if (st.combos.length > 1) { commit(); st.combos.splice(st.current, 1); st.current = Math.max(0, st.current - 1); st.selected = ""; ctx.status("已删除组合"); } else ctx.status("至少保留一个组合"); break;
      case "cv-undo": { const prev = undo.pop(); if (prev) { st.combos = JSON.parse(prev) as Combo[]; st.current = Math.min(st.current, st.combos.length - 1); st.selected = ""; } break; }
      case "cv-addx": { const v = Number($<HTMLInputElement>("#cv-gx").value); if (Number.isFinite(v)) st.customX.push(v); break; }
      case "cv-addy": { const v = Number($<HTMLInputElement>("#cv-gy").value); if (Number.isFinite(v)) st.customY.push(v); break; }
      case "cv-clear-guides": st.customX = []; st.customY = []; break;
      case "cv-center-x": if (s) { commit(); const [l, , r] = boxOf(s); s.x += c.w / 2 - (l + r) / 2; } break;
      case "cv-center-y": if (s) { commit(); const [, t, , b] = boxOf(s); s.y += c.h / 2 - (t + b) / 2; } break;
      case "cv-guides-from": if (s) { const [l, t, r, b] = boxOf(s); st.customX.push(l, (l + r) / 2, r); st.customY.push(t, (t + b) / 2, b); st.guides.custom = true; } break;
      case "cv-dup": if (s) { commit(); const n: Elem = { ...s, id: uid(), x: s.x + c.w * 0.03, y: s.y + c.h * 0.03 }; c.elems.push(n); st.selected = n.id; } break;
      case "cv-front": if (s) { c.elems = [...c.elems.filter((e) => e !== s), s]; } break;
      case "cv-del": if (s) { commit(); c.elems = c.elems.filter((e) => e !== s); st.selected = ""; } break;
      case "cv-copy-svg": void copy(exportSVG(), " SVG"); return;
      case "cv-copy-json": void copy(JSON.stringify(c, null, 2), "组合 JSON"); return;
      default: return;
    }
    render();
  });
  document.addEventListener("keydown", (ev) => {
    if (document.body.dataset["tab"] !== "canvas") return;
    const tag = (ev.target as Element).tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const s = sel();
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); $("#cv-undo").click(); return; }
    if (!s) return;
    const d = ev.shiftKey ? 10 : 1, mv: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }, m = mv[ev.key];
    if (m) { ev.preventDefault(); commit(); s.x += m[0]; s.y += m[1]; render(); }
    else if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); commit(); combo().elems = combo().elems.filter((e) => e !== s); st.selected = ""; render(); }
    else if (ev.key === "Escape") { st.selected = ""; render(); }
  });

  function exportSVG(): string {
    const c = combo();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.w} ${c.h}" width="${c.w}" height="${c.h}">\n<title>${esc(c.name)}</title>\n<rect width="${c.w}" height="${c.h}" fill="${HEX[c.ground]}"/>\n${c.elems.map(draw).join("\n")}\n</svg>\n`;
  }
  async function copy(text: string, what: string): Promise<void> {
    try { await navigator.clipboard.writeText(text); ctx.status(`已复制${what}`); }
    catch { const ta = $<HTMLTextAreaElement>("#cv-fallback"); ta.hidden = false; ta.value = text; ta.select(); ctx.status("内容已选中，按 Ctrl/⌘ + C 复制"); }
  }

  // the static parts of the panel
  const g = st.guides, chk = (k: keyof Guides, label: string): string => `<label class="xd-check"><input type="checkbox" name="guide" value="${k}"${g[k] ? " checked" : ""}>${label}</label>`;
  $("#cv-guides").innerHTML = [
    chk("snap", "吸附 Snap"), chk("artboard", "画板边与中线"), chk("thirds", "三分线"), chk("margins", "边距 10%"),
    chk("rows", "标识行中线"), chk("tangents", "点上下切线"), chk("columns", "标识列线"), chk("inkbox", "标识墨框"), chk("clear", "标识留白"),
    chk("elements", "其他元素边与中线"), chk("custom", "自定参考线"),
  ].join("");
  $("#cv-ground").innerHTML = (Object.keys(HEX) as Ink[]).map((k) => `<option value="${k}">${INK_NAMES[k]}底</option>`).join("");
  return {
    render,
    getCombos: () => JSON.parse(JSON.stringify(st.combos)) as Combo[],
    getUsage: () => ({ ...st.usage }),
    standards: STDS, svgOf, inkName: (i) => INK_NAMES[i],
    setUsage: (u) => { st.usage = { ...st.usage, ...u }; render(); document.dispatchEvent(new CustomEvent("xd-usage")); },
    setCombos: (c) => { const ok = c.filter(isCombo); if (!ok.length) return; commit(); st.combos = JSON.parse(JSON.stringify(ok)) as Combo[]; st.current = 0; st.selected = ""; render(); },
  };
}
