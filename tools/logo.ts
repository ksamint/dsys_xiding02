/* The one source of the 西顶 mark is design-system/logo.json: the 32 marks (centre, radius, pair half-distance, drawn
   or not), the line weight of the Circle style, the radius of the Point style, and the combinations adopted from the
   logo canvas. It is edited in 西顶点阵 (src/dots) and saved there with 保存为最新; this tool applies it, writing every
   copy the applications draw from:
     - design-system/components/src/xiding.ts (the @logo block; bundle.js is rebuilt from it),
     - src/shared/mark.ts (the pages), cards/xiding-card/src/card.ts (the business card), both @logo blocks,
     - cards/xiding-qr/web/src/mark-data.ts (the QR card),
     - the mark-* tokens in design-system/tokens.json,
     - design-system/assets/Logos: the eleven mark files and the avatar (and with --png the two PNG files),
     - design-system/assets/Temple: 西頂廣仁宮's lockup and symbol, the master's dots in the VI's frame, no square,
     - the Photo and TempleSign previews, which carry a drawn mark.
   Usage:
     node --experimental-strip-types tools/logo.ts                 write everything from logo.json
     node --experimental-strip-types tools/logo.ts --from <file>   first take marks, ring, point and combinations
                                                                   from a file saved by the editor (its latest/master
                                                                   or latest/canvas document, or both in one object)
     node --experimental-strip-types tools/logo.ts --png           also redraw the PNG files (a person reviews them)
     node --experimental-strip-types tools/logo.ts --check         exit 1 if any copy differs from logo.json */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url).pathname;
const DS = join(ROOT, "design-system");
const LOGO_FILE = join(DS, "logo.json");
const LOGOS = join(DS, "assets/Logos");
const TEMPLE = join(DS, "assets/Temple");
const VI_SRC = join(ROOT, "brand/xiding-guangren-vi/brand-assets");
const ROW_NAMES = "ABCDEFGH";

export interface LogoMark { id: string; x: number; y: number; r: number; half: number; alive: boolean }
export interface LogoDoc {
  $comment?: string;
  version: number;
  adopted: string;
  by: string;
  axis: number;
  clear: number;
  ring: number;
  point: number;
  marks: LogoMark[];
  combinations: unknown[];
  /** The owner's decisions on the usage standards of 组合画布 (src/dots/standards.ts): id → adopt, reject or pending. */
  usage?: Record<string, "adopt" | "reject" | "pending">;
  /** Versions the dots replaced, kept as references only: never drawn, never copied (RETIRED_NOTE). */
  retired?: Retired[];
}

/** A replaced version of the dots, kept in logo.json as a reference only. */
export interface Retired { version: number; adopted: string; retired: string; note: string; marks: LogoMark[] }
export const RETIRED_NOTE = "旧版，停用，仅作参照 · Old version: do not use; kept as a reference only";

export function readLogo(file = LOGO_FILE): LogoDoc {
  const doc = JSON.parse(readFileSync(file, "utf8")) as LogoDoc;
  const errs = validate(doc);
  if (errs.length) throw new Error(`logo.json: ${errs.join("; ")}`);
  return doc;
}

export function validate(doc: LogoDoc): string[] {
  const errs: string[] = [];
  const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  if (!Array.isArray(doc.marks) || doc.marks.length !== 32) errs.push(`32 marks expected, found ${Array.isArray(doc.marks) ? doc.marks.length : "none"}`);
  (doc.marks ?? []).forEach((m, i) => {
    const want = `${ROW_NAMES[Math.floor(i / 4)]}${(i % 4) + 1}`;
    if (m.id !== want) errs.push(`mark ${i} should be ${want}, is ${m.id}`);
    if (!num(m.x) || !num(m.y) || !num(m.r) || !num(m.half) || m.r <= 0 || m.half < 0 || typeof m.alive !== "boolean") errs.push(`${m.id}: x, y, r > 0, half >= 0 and alive are required`);
  });
  if (!(doc.marks ?? []).some((m) => m.alive)) errs.push("no mark is drawn");
  for (const k of ["axis", "clear", "ring", "point"] as const) if (!num(doc[k]) || doc[k] <= (k === "axis" ? -Infinity : 0)) errs.push(`${k} must be a positive number`);
  if (!Array.isArray(doc.combinations)) errs.push("combinations must be a list");
  for (const r of doc.retired ?? []) {
    if (r.note !== RETIRED_NOTE) errs.push(`retired version ${r.version}: its note must read "${RETIRED_NOTE}"`);
    if (!Array.isArray(r.marks) || r.marks.length !== 32) errs.push(`retired version ${r.version}: 32 marks expected`);
  }
  if (doc.usage !== undefined && (typeof doc.usage !== "object" || doc.usage === null || Object.values(doc.usage).some((v) => !["adopt", "reject", "pending"].includes(v)))) errs.push("usage must map each standard to adopt, reject or pending");
  return errs;
}

const n = (v: number, d = 4): string => String(Math.round(v * 10 ** d) / 10 ** d);
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

/** What every copy is written from: the drawn marks, their circles, the ink box, the common radius and pair spacing. */
export function derive(doc: LogoDoc) {
  const alive = doc.marks.filter((m) => m.alive);
  const circles: [number, number, number][] = alive.flatMap((m): [number, number, number][] => (m.half ? [[r4(m.x - m.half), m.y, m.r], [r4(m.x + m.half), m.y, m.r]] : [[m.x, m.y, m.r]]));
  const box = {
    left: r4(Math.min(...circles.map(([x, , r]) => x - r))), right: r4(Math.max(...circles.map(([x, , r]) => x + r))),
    top: r4(Math.min(...circles.map(([, y, r]) => y - r))), bottom: r4(Math.max(...circles.map(([, y, r]) => y + r))),
  };
  const count = new Map<number, number>();
  for (const m of alive) count.set(m.r, (count.get(m.r) ?? 0) + 1);
  const R = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 26;
  const half = alive.find((m) => m.half > 0)?.half ?? 0;
  const center = { x: r4((box.left + box.right) / 2), y: r4((box.top + box.bottom) / 2) };
  return { alive, circles, box, R, half, center, clear: doc.clear, ring: doc.ring, point: doc.point };
}
type Derived = ReturnType<typeof derive>;

const HEAD = "written by `npm run logo:apply` from design-system/logo.json; edit the mark in 西顶点阵, not here";
const markList = (d: Derived, indent: string): string =>
  d.alive.map((m) => `${indent}  { id: "${m.id}", x: ${n(m.x)}, y: ${n(m.y)}, r: ${n(m.r)}, half: ${n(m.half)} },`).join("\n");

function bundleBlock(d: Derived): string {
  const i = "  ";
  return `${i}// ${HEAD}
${i}const LOGO: { id: string; x: number; y: number; r: number; half: number }[] = [
${markList(d, i)}
${i}];
${i}const R = ${n(d.R)};
${i}const BOUNDS = { left: ${n(d.box.left)}, right: ${n(d.box.right)}, top: ${n(d.box.top)}, bottom: ${n(d.box.bottom)} };
${i}const CENTER = { x: ${n(d.center.x)}, y: ${n(d.center.y)} };
${i}const PAD = ${n(d.clear)};`;
}
function pagesBlock(d: Derived): string {
  return `// ${HEAD}
const LOGO: readonly { id: string; x: number; y: number; r: number; half: number }[] = [
${markList(d, "")}
];
const R = ${n(d.R)};
const BOUNDS = { left: ${n(d.box.left)}, right: ${n(d.box.right)}, top: ${n(d.box.top)}, bottom: ${n(d.box.bottom)} } as const;
const CLEAR = ${n(d.clear)};
const RING = ${n(d.ring)};
const POINT = ${n(d.point)};`;
}
function cardBlock(d: Derived): string {
  return `// ${HEAD}
const LOGO_CIRCLES: readonly (readonly [number, number, number])[] = [
${d.circles.map(([x, y, r]) => `  [${n(x)}, ${n(y)}, ${n(r)}],`).join("\n")}
];
const LOGO_BOX = { x: ${n(d.box.left)}, y: ${n(d.box.top)}, w: ${n(d.box.right - d.box.left)}, h: ${n(d.box.bottom - d.box.top)} } as const;`;
}
function qrFile(d: Derived): string {
  const rowOf = (y: number): number => [...new Set(d.circles.map((c) => c[1]))].sort((a, b) => a - b).indexOf(y);
  return `// The 西顶 mark: its circles in rows (A–H), source units of the 1200-unit field.
// ${HEAD}.
export const MARK_BOX = { x: ${n(d.box.left)}, y: ${n(d.box.top)}, w: ${n(d.box.right - d.box.left)}, h: ${n(d.box.bottom - d.box.top)} } as const;
export const MARK_R = ${n(d.R)};
/** [x, y, row] — row 0 is the top row. */
export const MARK_DOTS: ReadonlyArray<readonly [number, number, number]> = [
${d.circles.map(([x, y]) => `  [${n(x)}, ${n(y)}, ${rowOf(y)}]`).join(",\n")}
];
`;
}

/** Put `content` between the @logo markers of `text` (lines `// @logo:begin` and `// @logo:end`, any indent). */
export function withBlock(text: string, content: string, where: string): string {
  const m = /^([ \t]*)\/\/ @logo:begin\n[\s\S]*?^[ \t]*\/\/ @logo:end$/m.exec(text);
  if (!m) throw new Error(`${where}: no // @logo:begin … // @logo:end block`);
  return text.slice(0, m.index) + `${m[1]}// @logo:begin\n${content}\n${m[1]}// @logo:end` + text.slice(m.index + m[0].length);
}

// ---------------- the logo files ----------------
type Colorway = "teal" | "ink" | "night" | "tealInk";
type Style = "dot" | "ring" | "point";
// every colour from design-system/tokens.json: a colour token's value (its light value where it has themes)
const TOKENS_JSON = JSON.parse(readFileSync(join(DS, "tokens.json"), "utf8")) as { color: { tokens: { name: string; value: string | Record<string, string> }[] } };
const tk = (name: string): string => {
  const v = TOKENS_JSON.color.tokens.find((x) => x.name === name)?.value, hex = typeof v === "string" ? v : v?.["light"];
  if (!hex) throw new Error(`no colour token ${name}`);
  return hex;
};
const COLORWAYS: Record<Colorway, { bg: string; fg: string }> = {
  teal: { bg: tk("brand-teal"), fg: tk("brand-white") }, ink: { bg: tk("brand-white"), fg: tk("brand-black") },
  night: { bg: tk("brand-black"), fg: tk("brand-white") }, tealInk: { bg: tk("brand-white"), fg: tk("brand-teal") },
};
export const MARK_FILES: [string, Colorway, Style, boolean][] = [
  ["xiding-mark-teal-dot.svg", "teal", "dot", true], ["xiding-mark-ink-dot.svg", "ink", "dot", true], ["xiding-mark-night-dot.svg", "night", "dot", true],
  ["xiding-mark-tealInk-ring.svg", "tealInk", "ring", true], ["xiding-mark-ink-ring.svg", "ink", "ring", true], ["xiding-mark-night-ring.svg", "night", "ring", true],
  ["xiding-mark-ink-point.svg", "ink", "point", true], ["xiding-mark-night-point.svg", "night", "point", true],
  ["xiding-mark-ink-dot-transparent.svg", "ink", "dot", false], ["xiding-mark-night-dot-transparent.svg", "night", "dot", false],
  ["xiding-mark-tealInk-dot-transparent.svg", "tealInk", "dot", false],
];
const f3 = (v: number): string => n(v, 3);

function markSVG(d: Derived, colorway: Colorway, style: Style, field: boolean): string {
  const b = d.box, pad = d.clear, cw = COLORWAYS[colorway];
  const x = b.left - pad, y = b.top - pad, w = b.right - b.left + 2 * pad, h = b.bottom - b.top + 2 * pad;
  const dot = ([cx, cy, r]: [number, number, number]): string => style === "ring"
    ? `<circle cx="${f3(cx)}" cy="${f3(cy)}" r="${f3(r - d.ring / 2)}" fill="none" stroke="${cw.fg}" stroke-width="${f3(d.ring)}"></circle>`
    : `<circle cx="${f3(cx)}" cy="${f3(cy)}" r="${style === "point" ? f3(d.point) : f3(r)}" fill="${cw.fg}"></circle>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f3(x)} ${f3(y)} ${f3(w)} ${f3(h)}" width="${f3(w)}" height="${f3(h)}">
<title>Xiding mark</title>
${field ? `<rect x="${f3(x)}" y="${f3(y)}" width="${f3(w)}" height="${f3(h)}" fill="${cw.bg}"></rect>` : ""}
<g id="mark">
${d.circles.map(dot).join("\n")}
</g>
</svg>
`;
}
function avatarSVG(d: Derived): string {
  const b = d.box, side = b.bottom - b.top + 2 * d.clear, x = d.center.x - side / 2, y = b.top - d.clear, cw = COLORWAYS.teal;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f3(x)} ${f3(y)} ${f3(side)} ${f3(side)}" width="${f3(side)}" height="${f3(side)}">
<title>Avatar, temple teal</title>
<rect x="${f3(x)}" y="${f3(y)}" width="${f3(side)}" height="${f3(side)}" fill="${cw.bg}"></rect>
${d.circles.map(([cx, cy, r]) => `<circle cx="${f3(cx)}" cy="${f3(cy)}" r="${f3(r)}" fill="${cw.fg}"></circle>`).join("\n")}
</svg>
`;
}

// ---------------- 西頂廣仁宮: the VI's frame and lettering, the master's dots, no square ----------------
export const TEMPLE_INKS: [string, string][] = [["teal", "青綠"], ["white", "純白"], ["ivory", "象牙白"], ["sand", "砂金"]];
/** Each temple ink's token: the VI's drawings carry slightly different values of these colours; the system's
    tokens are the one source. */
const TEMPLE_TOKENS: Record<string, string> = { teal: "vi-teal", white: "brand-white", ivory: "vi-ivory", sand: "vi-sand" };
const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
/** The VI symbol in a lockup: its square, and its 32 dot shapes as marks in PDF points (row by row). */
function viSymbol(svg: string): { square: [number, number, number, number]; marks: { x: number; y: number; r: number; half: number }[] } {
  const m = /<path([^>]*?) d="([^"]*)"/.exec(svg);
  if (!m) throw new Error("the VI lockup has no symbol path");
  const sub = (m[2] ?? "").split(/\s(?=M\s)/);
  const outer = (sub[0]?.match(NUM) ?? []).map(Number), xs = outer.filter((_, i) => i % 2 === 0), ys = outer.filter((_, i) => i % 2 === 1);
  const marks = sub.slice(1).filter((t) => new Set(t.match(NUM) ?? []).size > 4).map((t) => {
    const v = (t.match(NUM) ?? []).map(Number), px = v.filter((_, i) => i % 2 === 0), py = v.filter((_, i) => i % 2 === 1);
    const x0 = Math.min(...px), x1 = Math.max(...px), y0 = Math.min(...py), y1 = Math.max(...py), half = (x1 - x0 - (y1 - y0)) / 2;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: (y1 - y0) / 2, half: half < 0.05 ? 0 : half };
  }).sort((a, b) => (Math.abs(a.y - b.y) < 2 ? a.x - b.x : a.y - b.y));
  if (marks.length !== 32) throw new Error(`expected 32 dot shapes, found ${marks.length}`);
  return { square: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], marks };
}
/** Uniform scale and offset taking the master's mark centres onto the VI's, least squares: where the master sits in the VI. */
function fitInto(doc: LogoDoc, vi: { x: number; y: number }[]): { k: number; tx: number; ty: number } {
  const a = doc.marks, nM = a.length, mean = (p: { x: number; y: number }[], key: "x" | "y"): number => p.reduce((s, c) => s + c[key], 0) / nM;
  const [mx, my, vx, vy] = [mean(a, "x"), mean(a, "y"), mean(vi, "x"), mean(vi, "y")];
  let num = 0, den = 0;
  a.forEach((c, i) => { const t = vi[i] as { x: number; y: number }; num += (c.x - mx) * (t.x - vx) + (c.y - my) * (t.y - vy); den += (c.x - mx) ** 2 + (c.y - my) ** 2; });
  const k = num / den;
  return { k, tx: vx - k * mx, ty: vy - k * my };
}
function templeFiles(doc: LogoDoc, d: Derived): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [ink, zh] of TEMPLE_INKS) {
    const src = readFileSync(join(VI_SRC, `logo-lockup-${ink}.svg`), "utf8");
    const { square, marks } = viSymbol(src), { k, tx, ty } = fitInto(doc, marks);
    const dots = d.circles.map(([cx, cy, r]) => `<circle cx="${f3(k * cx + tx)}" cy="${f3(k * cy + ty)}" r="${f3(k * r)}"/>`).join("");
    const colour = tk(TEMPLE_TOKENS[ink] ?? "brand-black");
    out[`xiding-temple-lockup-${ink}.svg`] = src
      .replace(/<title>[^<]*<\/title>/, `<title>完整標誌組合 · ${zh} · 無底框</title>`)
      .replace(/<path[^>]*? d="[^"]*"[^>]*\/>/, `<g>${dots}</g>`)
      .replace(/(<g transform="translate\([^)]*\)" fill=")[^"]+(")/, `$1${colour}$2`);
    const g = /<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)" fill="([^"]+)">/.exec(src);
    const [gx, gy] = [Number(g?.[1] ?? 0), Number(g?.[2] ?? 0)];
    const [x0, y0, x1, y1] = square;
    out[`xiding-temple-symbol-${ink}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f3(x0 + gx)} ${f3(y0 + gy)} ${f3(x1 - x0)} ${f3(y1 - y0)}" width="${f3(x1 - x0)}pt" height="${f3(y1 - y0)}pt">
<title>標誌 · ${zh} · 無底框</title>
<g transform="translate(${gx} ${gy})" fill="${colour}">${dots}</g>
</svg>
`;
  }
  return out;
}

// ---------------- every output ----------------
function tokensJSON(d: Derived): string {
  const t = JSON.parse(readFileSync(join(DS, "tokens.json"), "utf8")) as { mark: { tokens: { name: string; value: string }[] } };
  const set: Record<string, number> = { "mark-width": d.box.right - d.box.left, "mark-height": d.box.bottom - d.box.top, "mark-dot": d.R, "mark-pair": d.half, "mark-clear": d.clear, "mark-ring": d.ring, "mark-point": d.point };
  for (const tk of t.mark.tokens) if (tk.name in set) tk.value = n(set[tk.name] ?? 0);
  const w = t.mark.tokens.find((tk) => tk.name === "mark-width") as { usage?: string } | undefined;
  if (w) w.usage = `Ink width of the mark, x ${n(d.box.left)} to ${n(d.box.right)} (design-system/logo.json).`;
  return JSON.stringify(t, null, 1) + "\n";
}

/** path (repository-relative) → the contents logo.json gives it. bundle.js is left to tools/bundle.ts. */
export function outputs(doc = readLogo()): Record<string, string> {
  const d = derive(doc), out: Record<string, string> = {};
  const block = (path: string, content: string): void => { out[path] = withBlock(readFileSync(join(ROOT, path), "utf8"), content, path); };
  block("design-system/components/src/xiding.ts", bundleBlock(d));
  block("src/shared/mark.ts", pagesBlock(d));
  block("cards/xiding-card/src/card.ts", cardBlock(d));
  out["cards/xiding-qr/web/src/mark-data.ts"] = qrFile(d);
  out["design-system/tokens.json"] = tokensJSON(d);
  for (const [name, c, s, field] of MARK_FILES) out[`design-system/assets/Logos/${name}`] = markSVG(d, c, s, field);
  out["design-system/assets/Logos/xiding-avatar-teal.svg"] = avatarSVG(d);
  for (const [name, body] of Object.entries(templeFiles(doc, d))) out[`design-system/assets/Temple/${name}`] = body;
  // the component previews that carry a drawn mark: the pages' markSvg() shape, in the surrounding colour
  for (const name of ["Photo", "TempleSign"]) {
    const path = `design-system/components/${name}/preview.html`;
    out[path] = readFileSync(join(ROOT, path), "utf8").replace(/<svg class="xd-mark"([^>]*)>[\s\S]*?<\/svg>/g, (svg, attrs: string) => {
      const ring = svg.includes("stroke="), b = d.box, p = d.clear;
      const view = `viewBox="${n(b.left - p, 2)} ${n(b.top - p, 2)} ${n(b.right - b.left + 2 * p, 2)} ${n(b.bottom - b.top + 2 * p, 2)}"`;
      const body = d.circles.map(([cx, cy, r]) => ring
        ? `<circle cx="${n(cx, 2)}" cy="${n(cy, 2)}" r="${n(r - d.ring / 2, 2)}" fill="none" stroke="currentColor" stroke-width="${n(d.ring, 2)}"/>`
        : `<circle cx="${n(cx, 2)}" cy="${n(cy, 2)}" r="${n(r, 2)}" fill="currentColor"/>`).join("");
      return `<svg class="xd-mark"${attrs.replace(/viewBox="[^"]*"/, view)}>${body}</svg>`;
    });
  }
  out["design-system/design-system.json"] = indexed(out);
  return out;
}

/** design-system.json with the size and the MD5 (`blob`) of every asset file: the ones written here, the rest as on disk (the PNGs). */
function indexed(out: Record<string, string>): string {
  const path = "design-system/design-system.json";
  const index = JSON.parse(readFileSync(join(ROOT, path), "utf8")) as { assetGroups: Record<string, { files: Record<string, { name: string; blob: string; size: number }> }> };
  for (const group of ["Logos", "Temple"]) {
    for (const f of Object.values(index.assetGroups[group]?.files ?? {})) {
      const file = `design-system/assets/${group}/${f.name}`;
      const bytes = file in out ? Buffer.from(out[file] ?? "", "utf8") : readFileSync(join(ROOT, file));
      f.size = bytes.length;
      f.blob = createHash("md5").update(bytes).digest("hex");
    }
  }
  return `${JSON.stringify(index, null, 1)}\n`;
}

/** The files that differ from what logo.json gives. */
export function stale(doc = readLogo()): string[] {
  return Object.entries(outputs(doc)).filter(([p, body]) => { try { return readFileSync(join(ROOT, p), "utf8") !== body; } catch { return true; } }).map(([p]) => p);
}

/** Take marks, ring, point, combinations and the usage decisions from a file the editor saved, into logo.json. */
export function take(file: string): LogoDoc {
  const doc = readLogo(), raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  const before = { version: doc.version, adopted: doc.adopted, marks: doc.marks.map((m) => ({ ...m })) };
  const master = (raw["master"] ?? raw) as Partial<LogoDoc>, canvas = (raw["canvas"] ?? raw) as { combos?: unknown[]; combinations?: unknown[] };
  // the editor's store keeps the marks in order without ids: they take the ids of logo.json by position
  // every value to 0.0001 u, so float noise from the editor's arithmetic never reaches the source
  const q = (v: number): number => Math.round(v * 1e4) / 1e4;
  if (Array.isArray(master.marks)) doc.marks = master.marks.map((m, i) => ({ id: m.id ?? doc.marks[i]?.id ?? "", x: q(m.x), y: q(m.y), r: q(m.r), half: q(m.half), alive: m.alive }));
  if (typeof master.ring === "number") doc.ring = master.ring;
  if (typeof master.point === "number") doc.point = master.point;
  const combos = canvas.combos ?? canvas.combinations;
  // decisions on the usage standards: saved on their own (latest/usage) or with the canvas
  const usage = ((raw["usage"] as { decisions?: unknown } | undefined)?.decisions ?? (canvas as { usage?: unknown }).usage) as LogoDoc["usage"] | undefined;
  if (usage) doc.usage = { ...usage };
  // with decisions, logo.json keeps the combinations of the adopted standards only: the canvas's other studies stay studies
  if (Array.isArray(combos)) doc.combinations = doc.usage ? combos.filter((c) => { const id = (c as { std?: unknown }).std; return typeof id === "string" && doc.usage?.[id] === "adopt"; }) : combos;
  // the dots the save replaces are kept as a reference only, tagged old: nothing draws or copies them
  const moved = doc.marks.some((m, i) => { const b = before.marks[i]; return !b || m.alive !== b.alive || (["x", "y", "r", "half"] as const).some((k) => Math.abs(m[k] - b[k]) > 1e-9); });
  if (moved) doc.retired = [...(doc.retired ?? []), { version: before.version, adopted: before.adopted, retired: new Date().toISOString().slice(0, 10), note: RETIRED_NOTE, marks: before.marks }];
  const errs = validate(doc);
  if (errs.length) throw new Error(`the saved file does not make a valid logo: ${errs.join("; ")}`);
  doc.version += 1;
  doc.adopted = new Date().toISOString().slice(0, 10);
  doc.by = "owner";
  return doc;
}

async function pngs(): Promise<void> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  // whole pixels
  const size = (svg: string): [number, number] => { const v = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(readFileSync(join(LOGOS, svg), "utf8")); return [Math.round(Number(v?.[1] ?? 1024)), Math.round(Number(v?.[2] ?? 1024))]; };
  // the mark at its SVG's own size; the avatar is always 1024 square
  for (const [png, svg, fixed] of [["xiding-mark-teal-dot.png", "xiding-mark-teal-dot.svg", null], ["xiding-avatar-teal.png", "xiding-avatar-teal.svg", 1024]] as const) {
    const [w, h] = fixed ? [fixed, fixed] : size(svg);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const src = readFileSync(join(LOGOS, svg), "utf8").replace(/ width="[^"]*" height="[^"]*"/, ` width="${w}" height="${h}" preserveAspectRatio="none"`);
    await page.setContent(`<html><body style="margin:0">${src}</body></html>`);
    writeFileSync(join(LOGOS, png), await page.locator("svg").screenshot());
    await page.close();
  }
  await browser.close();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), at = args.indexOf("--from");
  if (args.includes("--check")) {
    const s = stale();
    if (s.length) { console.error(`out of step with design-system/logo.json (run \`npm run logo:apply\`):\n  ${s.join("\n  ")}`); process.exit(1); }
    console.log("logo: every copy matches design-system/logo.json");
  } else {
    const doc = at >= 0 && args[at + 1] ? take(args[at + 1] as string) : readLogo();
    if (at >= 0) writeFileSync(LOGO_FILE, JSON.stringify(doc, null, 1) + "\n");
    mkdirSync(TEMPLE, { recursive: true });
    const files = outputs(doc);
    for (const [p, body] of Object.entries(files)) writeFileSync(join(ROOT, p), body);
    const { buildBundle } = (await import(new URL("./bundle.ts", import.meta.url).href)) as { buildBundle(): string };
    writeFileSync(join(DS, "components/bundle.js"), buildBundle());
    if (args.includes("--png")) { await pngs(); writeFileSync(join(ROOT, "design-system/design-system.json"), indexed(files)); }
    console.log(`logo: version ${doc.version}, ${derive(doc).circles.length} circles; ${Object.keys(files).length} files written, bundle rebuilt${args.includes("--png") ? ", PNG files redrawn (a person reviews them before their SHA-256 goes into public.manifest.json)" : ""}`);
  }
}

// The bundle is read by tests that compare it with logo.json.
export function bundleCircles(): { cx: number; cy: number; r: number }[] {
  const sandbox: Record<string, unknown> = {};
  vm.runInNewContext(readFileSync(join(DS, "components/bundle.js"), "utf8"), sandbox);
  return JSON.parse(JSON.stringify((sandbox["Xiding"] as { circles(): unknown }).circles())) as { cx: number; cy: number; r: number }[];
}
