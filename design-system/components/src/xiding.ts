/* 西顶 XIDING — brand bundle source. Compiled to components/bundle.js with tsc.
   The mark is written from design-system/logo.json (`npm run logo:apply`); the business-card layout is ported from the Xiding mark studio:
   same point data, same constants, same formulas. Functions return SVG or HTML strings, so they
   work in any page, slide or canvas without a framework. */

// @tokens:begin
// Generated from design-system/tokens.json by tools/tokens-sync.ts: do not edit; run npm run tokens:apply.
type TokenName =
  | "paper"
  | "paper@dark"
  | "surface"
  | "surface@dark"
  | "ink"
  | "ink@dark"
  | "muted"
  | "muted@dark"
  | "line"
  | "line@dark"
  | "teal"
  | "teal@dark"
  | "teal-text"
  | "teal-text@dark"
  | "focus"
  | "focus@dark"
  | "brand-teal"
  | "brand-black"
  | "brand-white"
  | "ink-arts"
  | "ink-academy"
  | "ink-lifestyle"
  | "on-ink-arts"
  | "on-ink-academy"
  | "on-ink-lifestyle"
  | "guide-trim"
  | "guide-safe"
  | "vi-teal"
  | "vi-red"
  | "vi-sand"
  | "vi-mauve"
  | "vi-ivory"
  | "vi-charcoal"
  | "vi-teal-deep"
  | "print-crop"
  | "print-muted"
  | "print-muted-night"
  | "screen-high"
  | "screen-medium"
  | "photo-empty"
  | "photo-night"
  | "tool-guide"
  | "tool-group-blue"
  | "tool-group-orange"
  | "tool-group-violet"
  | "tool-ref"
  | "tool-label"
  | "tool-ratio"
  | "tool-dg-line"
  | "tool-dg-clear"
  | "tool-dg-dim"
  | "tool-dg-text";
const TOKENS: Readonly<Record<TokenName, string>> = {
  "paper": "#EEF2F1",
  "paper@dark": "#000000",
  "surface": "#FFFFFF",
  "surface@dark": "#141B1A",
  "ink": "#000000",
  "ink@dark": "#FFFFFF",
  "muted": "#4E5A58",
  "muted@dark": "#A9B6B3",
  "line": "#CDD6D4",
  "line@dark": "#2C3836",
  "teal": "#628F8A",
  "teal@dark": "#7FA9A3",
  "teal-text": "#3D6560",
  "teal-text@dark": "#9CC2BC",
  "focus": "#2F5B56",
  "focus@dark": "#9CC2BC",
  "brand-teal": "#628F8A",
  "brand-black": "#000000",
  "brand-white": "#FFFFFF",
  "ink-arts": "#628F8A",
  "ink-academy": "#000000",
  "ink-lifestyle": "#FFFFFF",
  "on-ink-arts": "#FFFFFF",
  "on-ink-academy": "#FFFFFF",
  "on-ink-lifestyle": "#000000",
  "guide-trim": "#E0457B",
  "guide-safe": "#2F8FD8",
  "vi-teal": "#559895",
  "vi-red": "#A14A49",
  "vi-sand": "#C3A585",
  "vi-mauve": "#8A7E84",
  "vi-ivory": "#F3F1E8",
  "vi-charcoal": "#404041",
  "vi-teal-deep": "#223F3E",
  "print-crop": "#9AA5A3",
  "print-muted": "#6B6B6C",
  "print-muted-night": "#A6A6A6",
  "screen-high": "#DEDEDE",
  "screen-medium": "#999999",
  "photo-empty": "#E6E4DC",
  "photo-night": "#1A1A1A",
  "tool-guide": "#C7409B",
  "tool-group-blue": "#2F6FDE",
  "tool-group-orange": "#D2691E",
  "tool-group-violet": "#7A4FD0",
  "tool-ref": "#16A3B8",
  "tool-label": "#1D2B2A",
  "tool-ratio": "#B8925F",
  "tool-dg-line": "#6FA9D8",
  "tool-dg-clear": "#E8799E",
  "tool-dg-dim": "#A8A69E",
  "tool-dg-text": "#C9C6BC",
};
// @tokens:end

type Colorway = "teal" | "ink" | "night" | "tealInk";
type MarkStyle = "dot" | "ring" | "point";
type Family = "serif" | "sans";

interface MarkOptions {
  colorway?: Colorway;
  style?: MarkStyle;
  size?: number;
  ring?: number;
  transparent?: boolean;
  ink?: string;
  ground?: string;
  sized?: boolean;
  title?: string;
}
interface BrandRowOptions { size?: string; color?: string }
interface Person {
  nameZh: string; nameEn: string; titleZh: string; titleEn: string;
  phone: string; email: string; web: string; address: string;
}
interface CardOptions {
  side?: "front" | "back";
  person?: Partial<Person>;
  front?: Colorway;
  back?: "paper" | "ink" | "teal";
  orientation?: "landscape" | "portrait";
  backLayout?: "left" | "center";
  guides?: boolean;
  bleed?: boolean;
  style?: MarkStyle;
  size?: number;
  ring?: number;
}
type Prim =
  | { t: "rect"; x: number; y: number; w: number; h: number; fill: string }
  | { t: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { t: "text"; text: string; x: number; y: number; size: number; family: Family; weight: number; spacing: number; anchor: "start" | "middle"; opacity: number; fill: string };

(function (root: any) {
  // ---------- the mark: 32 marks, 40 circles, 8 rows, in source units ----------
  // One source: design-system/logo.json, edited in 西顶点阵 (src/dots) and applied by `npm run logo:apply`, which
  // writes the block below. A mark is one circle, or a pair (`half`: half the distance between its two centres).
  // @logo:begin
  // written by `npm run logo:apply` from design-system/logo.json; edit the mark in 西顶点阵, not here
  const LOGO: { id: string; x: number; y: number; r: number; half: number }[] = [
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
  const BOUNDS = { left: 180.97, right: 1019.03, top: 36, bottom: 1392 };
  const CENTER = { x: 600, y: 714 };
  const PAD = 140;
  // @logo:end
  const ROWS = "ABCDEFGH";
  const COLORWAYS: Record<Colorway, { name: string; bg: string; fg: string }> = {
    teal: { name: "Temple teal", bg: TOKENS["brand-teal"], fg: TOKENS["brand-white"] },
    ink: { name: "Black on white", bg: TOKENS["brand-white"], fg: TOKENS["brand-black"] },
    night: { name: "White on black", bg: TOKENS["brand-black"], fg: TOKENS["brand-white"] },
    tealInk: { name: "Teal on white", bg: TOKENS["brand-white"], fg: TOKENS["brand-teal"] },
  };
  const STYLE_NAMES: Record<MarkStyle, string> = { dot: "Dot", ring: "Circle", point: "Point" };
  const PRESETS: [Colorway, MarkStyle][] = [
    ["teal", "dot"], ["ink", "dot"], ["night", "dot"], ["ink", "ring"],
    ["ink", "point"], ["night", "ring"], ["tealInk", "ring"], ["night", "point"],
  ];
  const SERIF = "'Noto Serif SC', 'Songti SC', 'SimSun', serif";
  const SANS = "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif";
  const familyOf = (f: Family) => (f === "serif" ? SERIF : SANS);
  const fam = (f: Family) => familyOf(f).replace(/'/g, "&apos;");

  type MarkPoint = { id: string; row: number; col: number; x: number; y: number; r: number; half: number };
  type Circle = { mark: MarkPoint; cx: number; cy: number; r: number };
  /** The marks of the master that are drawn, row by row. */
  function marksFor(): MarkPoint[] {
    return LOGO.map((m) => ({ id: m.id, row: ROWS.indexOf(m.id[0]), col: Number(m.id.slice(1)) - 1, x: m.x, y: m.y, r: m.r, half: m.half }));
  }
  function circlesFor(ms: MarkPoint[]): Circle[] {
    const out: Circle[] = [];
    ms.forEach((m) => {
      if (m.half) { out.push({ mark: m, cx: m.x - m.half, cy: m.y, r: m.r }, { mark: m, cx: m.x + m.half, cy: m.y, r: m.r }); }
      else { out.push({ mark: m, cx: m.x, cy: m.y, r: m.r }); }
    });
    return out;
  }

  const fmt = (n: number) => (Math.round(n * 100) / 100).toString();
  const fmt3 = (n: number) => (Math.round(n * 1000) / 1000).toString();
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  type State = { colorway: Colorway; style: MarkStyle; size: number; ring: number; transparent: boolean };
  function stateOf(o: MarkOptions): State {
    return {
      colorway: o.colorway || "teal", style: o.style || "dot",
      size: o.size == null ? 1 : o.size, ring: o.ring == null ? 6 : o.ring,
      transparent: !!o.transparent,
    };
  }
  /** A circle's radius as drawn: its own radius in the Dot and Circle styles, the point radius in the Point style. */
  const radius = (s: State, c: { r: number }) => (s.style === "point" ? 4 * s.size : c.r * s.size);
  function circleMarkup(s: State, c: { cx: number; cy: number; r: number }, fg: string): string {
    const r = radius(s, c);
    if (s.style === "ring") {
      const rr = Math.max(0.5, r - s.ring / 2);
      return `<circle cx="${fmt(c.cx)}" cy="${fmt(c.cy)}" r="${fmt(rr)}" fill="none" stroke="${fg}" stroke-width="${fmt(s.ring)}"/>`;
    }
    return `<circle cx="${fmt(c.cx)}" cy="${fmt(c.cy)}" r="${fmt(r)}" fill="${fg}"/>`;
  }
  type LockText = { text: string; x: number; y: number; size: number; anchor: "start" | "middle"; family: Family; weight: number; spacing: number; fit?: number };
  type Frame = { x: number; y: number; w: number; h: number; texts: LockText[] };
  function frame(_s: State): Frame {
    const L = BOUNDS.left, Rt = BOUNDS.right, T = BOUNDS.top, B = BOUNDS.bottom, pad = PAD;
    return { x: L - pad, y: T - pad, w: Rt - L + 2 * pad, h: B - T + 2 * pad, texts: [] };
  }
  function textMarkup(t: LockText, fg: string): string {
    const tx = t.anchor === "middle" && !t.fit ? t.x + (t.spacing * t.size) / 2 : t.x;
    const fit = t.fit ? ` textLength="${fmt(t.fit)}" lengthAdjust="spacing"` : ` letter-spacing="${t.spacing}em"`;
    return `<text x="${fmt(tx)}" y="${fmt(t.y)}" font-family="${fam(t.family)}" font-size="${fmt(t.size)}" font-weight="${t.weight}"${fit} text-anchor="${t.anchor}" fill="${fg}">${esc(t.text)}</text>`;
  }
  function svgOf(s: State, f: Frame, o: MarkOptions, extra: string): string {
    const cw = COLORWAYS[s.colorway];
    const fg = o.ink || cw.fg;
    const ground = o.ground || cw.bg;
    const cs = circlesFor(marksFor());
    const bg = s.transparent || ground === "none" ? "" : `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${ground}"/>`;
    const dims = o.sized ? ` width="${f.w}" height="${f.h}"` : "";
    const label = esc(o.title || "Xiding mark");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.x} ${f.y} ${f.w} ${f.h}"${dims} role="img" aria-label="${label}">\n<title>${label}</title>\n${bg}\n<g>\n${cs.map((c) => circleMarkup(s, c, fg)).join("\n")}\n</g>\n${f.texts.map((t) => textMarkup(t, fg)).join("\n")}\n${extra}</svg>\n`;
  }

  /** The mark, alone, exactly as the mark studio exports it. There is no lockup (removed by the owner on 2026-11-28). */
  function mark(o: MarkOptions = {}): string {
    const s = stateOf(o);
    return svgOf(s, frame(s), o, "");
  }

  /** Names joined by the pair dot, as inline HTML that takes the surrounding text colour. */
  function brandRow(parts: string[], o: BrandRowOptions = {}): string {
    const style = (o.size ? `font-size:${o.size};` : "") + (o.color ? `color:${o.color};` : "");
    const pair = `<svg class="xd-pair" viewBox="0 0 67.26 38" aria-hidden="true"><circle cx="19" cy="19" r="19"/><circle cx="48.26" cy="19" r="19"/></svg>`;
    return `<span class="xd-brandrow"${style ? ` style="${style}"` : ""}>${parts.map((p) => `<span>${esc(p)}</span>`).join(pair)}</span>`;
  }

  // ---------- business card: 90 × 54 mm, 2 mm bleed, 4 mm safe area ----------
  const BLEED = 2, SAFE = 4;
  const MARGIN = 6;   // mm from trim
  const SMALL = 2.1;  // ≈ 6 pt: every secondary line
  const LEAD = 3.4;   // mm between secondary lines
  const NAME = 4.8;   // ≈ 13.6 pt
  const INK_TOP = 0.84;
  const MARK_ASPECT = 844 / 1356;
  const ACCENT_TEXT = TOKENS["teal-text"];
  const BACKS = {
    paper: { bg: TOKENS["brand-white"], fg: TOKENS["brand-black"], mark: TOKENS["brand-teal"], name: "White" },
    ink: { bg: TOKENS["brand-black"], fg: TOKENS["brand-white"], mark: TOKENS["brand-white"], name: "Black" },
    teal: { bg: TOKENS["brand-teal"], fg: TOKENS["brand-white"], mark: TOKENS["brand-white"], name: "Teal" },
  };
  const ADDRESS = "北京市海淀区曙光街道西顶路西顶庙";
  // The three cards, as the mark studio holds them.
  // The fictional samples of cards/xiding-card/people.sample.json. The real people live only in
  // private/people.json; a private build passes them to Xiding.setPeople() (see tools/showcase.ts --people).
  const PEOPLE: Person[] = [
    { nameZh: "张三", nameEn: "Zhang San", titleZh: "首席执行官", titleEn: "CEO", phone: "+86 100 0000 0001", email: "zhangsan@example.com", web: "example.com", address: ADDRESS },
    { nameZh: "李四", nameEn: "Li Si", titleZh: "院长", titleEn: "Dean", phone: "+86 100 0000 0002", email: "lisi@example.com", web: "example.com", address: ADDRESS },
    { nameZh: "王小五", nameEn: "Wang Xiaowu", titleZh: "董事", titleEn: "Director", phone: "+86 100 0000 0003", email: "wangxiaowu@example.com", web: "example.com", address: ADDRESS },
  ];
  let mctx: CanvasRenderingContext2D | null = null;
  function measure(text: string, font: string): number | null {
    if (typeof document === "undefined") { return null; }
    if (!mctx) { mctx = document.createElement("canvas").getContext("2d"); }
    if (!mctx) { return null; }
    mctx.font = font;
    return mctx.measureText(text).width;
  }
  function textW(text: string, size: number, family: Family, weight: number, spacing: number): number {
    const chars = Array.from(text);
    let sum = 0;
    for (const c of chars) {
      const m = measure(c, `${weight} ${size * 10}px ${familyOf(family)}`);
      sum += m == null ? (c.charCodeAt(0) > 0x2e80 ? 1 : 0.56) * size * 10 : m;
    }
    return (sum + spacing * size * 10 * (chars.length - 1)) / 10;
  }
  // Chinese convention: a two-character name is opened up to the width of three.
  const nameSpacing = (name: string) => (Array.from(name.trim()).length === 2 ? 1 : 0.16);
  type CardState = Required<Pick<CardOptions, "front" | "back" | "orientation" | "backLayout">> & { mark: State };
  const cardSize = (c: CardState) => (c.orientation === "landscape" ? { w: 90, h: 54 } : { w: 54, h: 90 });
  function markPrims(c: CardState, cx: number, cy: number, height: number, fg: string): Prim[] {
    const s = c.mark, k = height / 1356;
    return circlesFor(marksFor()).map((p): Prim => {
      const r = s.style === "point" ? Math.max(0.14, 4 * k * s.size) : p.r * k * s.size;
      const x = cx + (p.cx - CENTER.x) * k, y = cy + (p.cy - CENTER.y) * k;
      if (s.style === "ring") {
        const sw = Math.max(0.08, s.ring * k);
        return { t: "circle", cx: x, cy: y, r: Math.max(0.05, r - sw / 2), stroke: fg, sw };
      }
      return { t: "circle", cx: x, cy: y, r, fill: fg };
    });
  }
  function txt(text: string, x: number, y: number, size: number, o: Partial<Prim & { t: "text" }>): Prim {
    return { t: "text", text, x, y, size, family: "sans", weight: 400, spacing: 0, anchor: "start", opacity: 1, fill: TOKENS["brand-black"], ...(o as object) } as Prim;
  }
  function pairDot(cx: number, cy: number, size: number, fill: string): Prim[] {
    const r = size * 0.19, d = r * 1.54;
    return [{ t: "circle", cx: cx - d / 2, cy, r, fill }, { t: "circle", cx: cx + d / 2, cy, r, fill }];
  }
  function pairRow(parts: string[], x: number, y: number, size: number, anchor: "start" | "middle", fill: string, opts: { family?: Family; weight?: number; spacing?: number } = {}): Prim[] {
    const family = opts.family || "sans", weight = opts.weight || 400, spacing = opts.spacing || 0;
    const gap = size * 1.5;
    const widths = parts.map((p) => textW(p, size, family, weight, spacing));
    const total = widths.reduce((s, v) => s + v, 0) + gap * 2 * Math.max(0, parts.length - 1);
    let cx = anchor === "middle" ? x - total / 2 : x;
    const out: Prim[] = [];
    parts.forEach((p, i) => {
      out.push(txt(p, cx, y, size, { family, weight, spacing, fill }));
      cx += widths[i];
      if (i < parts.length - 1) { out.push(...pairDot(cx + gap, y - size * 0.34, size, fill)); cx += gap * 2; }
    });
    return out;
  }
  function frontPrims(c: CardState): Prim[] {
    // The front carries the mark alone, centred on its field.
    const { w, h } = cardSize(c), cw = COLORWAYS[c.front];
    const ps: Prim[] = [{ t: "rect", x: -BLEED, y: -BLEED, w: w + 2 * BLEED, h: h + 2 * BLEED, fill: cw.bg }];
    ps.push(...markPrims(c, w / 2, h / 2, c.orientation === "landscape" ? 26 : 36, cw.fg));
    return ps;
  }
  // Split a line that runs past maxW (mm) into two balanced lines, preferring natural breaks
  // such as 区, 街道 or 路, so no line is left with a stray character or two.
  function wrapLine(text: string, size: number, maxW: number): string[] {
    const wOf = (str: string) => textW(str, size, "sans", 400, 0);
    if (wOf(text) <= maxW) { return [text]; }
    const chars = Array.from(text);
    let best = [text], bestScore = Infinity;
    for (let i = 1; i < chars.length; i++) {
      const a = chars.slice(0, i).join("").trim(), b = chars.slice(i).join("").trim();
      if (!a || !b) { continue; }
      const wa = wOf(a), wb = wOf(b);
      if (wa > maxW || wb > maxW) { continue; }
      const natural = /[区道路侧号市县镇 ,，]/.test(chars[i - 1]) ? 0 : 1;
      const score = Math.abs(wa - wb) + natural * maxW * 0.25;
      if (score < bestScore) { bestScore = score; best = [a, b]; }
    }
    return best;
  }
  function backPrims(c: CardState, f: Person): Prim[] {
    const { w, h } = cardSize(c), b = BACKS[c.back];
    const ps: Prim[] = [{ t: "rect", x: -BLEED, y: -BLEED, w: w + 2 * BLEED, h: h + 2 * BLEED, fill: b.bg }];
    const land = c.orientation === "landscape", center = c.backLayout === "center";
    const label = c.back === "paper" ? ACCENT_TEXT : b.fg, labelOp = c.back === "paper" ? 1 : 0.55;
    const nameZh = f.nameZh.trim(), nameEn = f.nameEn.trim();
    const titleLine = [f.titleZh.trim(), f.titleEn.trim()].filter(Boolean).join("  ");
    const rows = ([["M", f.phone], ["E", f.email], ["W", f.web], ["A", f.address]] as [string, string][])
      .map(([l, v]): [string, string] => [l, v.trim()]).filter(([, v]) => v);
    const bottom = h - MARGIN;
    if (!center) {
      const x = MARGIN;
      // Name block: Chinese name, then English name and title on the small size.
      const capTop = land ? 10.5 : 30;
      const nb = capTop + INK_TOP * NAME;
      if (nameZh) { ps.push(txt(nameZh, x, nb, NAME, { family: "serif", weight: 700, spacing: nameSpacing(nameZh), fill: b.fg })); }
      if (nameEn) { ps.push(txt(nameEn, x, nb + 4.6, SMALL, { weight: 600, spacing: 0.06, fill: b.fg })); }
      const tb = nb + 4.6 + LEAD;
      if (titleLine) { ps.push(txt(titleLine, x, tb, SMALL, { fill: b.fg, opacity: 0.62 })); }
      // Mark: landscape, its height is exactly the name block (name ink top to title baseline), set on the right margin.
      if (land) {
        const mh = tb - capTop;
        ps.push(...markPrims(c, w - MARGIN - (mh * MARK_ASPECT) / 2, capTop + mh / 2, mh, b.mark));
      } else {
        const mh = 15;
        ps.push(...markPrims(c, x + (mh * MARK_ASPECT) / 2, MARGIN + mh / 2, mh, b.mark));
      }
      // Contact block: one-letter labels in a hanging column, values aligned, set from the bottom margin up.
      const vx = x + 3.8, vw = w - MARGIN - vx;
      const lines: [string, string][] = [];
      rows.forEach(([l, v]) => wrapLine(v, SMALL, vw).forEach((piece, k) => lines.push([k === 0 ? l : "", piece])));
      lines.slice().reverse().forEach(([l, v], k) => {
        const y = bottom - k * LEAD;
        if (l) { ps.push(txt(l, x, y, SMALL * 0.86, { weight: 600, spacing: 0.04, fill: label, opacity: labelOp })); }
        ps.push(txt(v, vx, y, SMALL, { fill: b.fg }));
      });
      return ps;
    }
    // Centered: mark, name, then contacts in a calm column; phone and email share a line joined by a pair dot.
    const cx = w / 2, inner = w - 2 * MARGIN;
    const mh = land ? 9.5 : 15, mtop = land ? MARGIN : MARGIN + 4;
    ps.push(...markPrims(c, cx, mtop + mh / 2, mh, b.mark));
    const nb = (land ? 19.5 : 34) + INK_TOP * NAME;
    if (nameZh) { ps.push(txt(nameZh, cx, nb, NAME, { family: "serif", weight: 700, spacing: nameSpacing(nameZh), anchor: "middle", fill: b.fg })); }
    if (nameEn) { ps.push(txt(nameEn, cx, nb + 4.6, SMALL, { weight: 600, spacing: 0.06, anchor: "middle", fill: b.fg })); }
    if (titleLine) { ps.push(txt(titleLine, cx, nb + 4.6 + LEAD, SMALL, { anchor: "middle", fill: b.fg, opacity: 0.62 })); }
    const get = (l: string) => { const hit = rows.filter(([k]) => k === l)[0]; return hit ? hit[1] : ""; };
    const stack: string[][] = [];
    const pm = [get("M"), get("E")].filter(Boolean);
    if (land && pm.length === 2 && textW(pm.join("     "), SMALL, "sans", 400, 0) < inner) { stack.push(pm); }
    else { pm.forEach((v) => stack.push([v])); }
    if (get("W")) { stack.push([get("W")]); }
    if (get("A")) { wrapLine(get("A"), SMALL, inner).forEach((piece) => stack.push([piece])); }
    stack.slice().reverse().forEach((parts, k) => {
      const y = bottom - k * LEAD;
      if (parts.length > 1) { ps.push(...pairRow(parts, cx, y, SMALL, "middle", b.fg)); }
      else { ps.push(txt(parts[0], cx, y, SMALL, { anchor: "middle", fill: b.fg })); }
    });
    return ps;
  }
  function primsSVG(c: CardState, ps: Prim[], opts: { bleed: boolean; guides: boolean; label: string }): string {
    const { w, h } = cardSize(c);
    const vb = opts.bleed ? `${-BLEED} ${-BLEED} ${w + 2 * BLEED} ${h + 2 * BLEED}` : `0 0 ${w} ${h}`;
    const size = opts.bleed ? ` width="${w + 2 * BLEED}mm" height="${h + 2 * BLEED}mm"` : "";
    const body = ps.map((p) => {
      if (p.t === "rect") { return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.fill}"/>`; }
      if (p.t === "circle") {
        return p.stroke
          ? `<circle cx="${fmt3(p.cx)}" cy="${fmt3(p.cy)}" r="${fmt3(p.r)}" fill="none" stroke="${p.stroke}" stroke-width="${fmt3(p.sw == null ? 0.1 : p.sw)}"/>`
          : `<circle cx="${fmt3(p.cx)}" cy="${fmt3(p.cy)}" r="${fmt3(p.r)}" fill="${p.fill}"/>`;
      }
      const x = p.anchor === "middle" ? p.x + (p.spacing * p.size) / 2 : p.x;
      return `<text x="${fmt3(x)}" y="${fmt3(p.y)}" font-family="${fam(p.family)}" font-size="${p.size}" font-weight="${p.weight}" letter-spacing="${p.spacing}em" text-anchor="${p.anchor}" fill="${p.fill}"${p.opacity < 1 ? ` fill-opacity="${p.opacity}"` : ""}>${esc(p.text)}</text>`;
    }).join("\n");
    let guides = "";
    if (opts.guides) {
      guides = `<g fill="none" stroke="${TOKENS["guide-trim"]}" stroke-width="0.15"><rect x="0" y="0" width="${w}" height="${h}" stroke-dasharray="1 0.6"/><rect x="${SAFE}" y="${SAFE}" width="${w - 2 * SAFE}" height="${h - 2 * SAFE}" stroke="${TOKENS["guide-safe"]}" stroke-dasharray="0.4 0.6"/></g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${size} role="img" aria-label="${esc(opts.label)}">\n${body}\n${guides}</svg>\n`;
  }

  /** One side of the business card, as the mark studio lays it out. */
  function card(o: CardOptions = {}): string {
    const c: CardState = {
      front: o.front || "teal", back: o.back || "paper", orientation: o.orientation || "landscape",
      backLayout: o.backLayout || "left",
      mark: stateOf({ style: o.style, size: o.size, ring: o.ring }),
    };
    const person: Person = { ...PEOPLE[0], ...(o.person || {}) };
    const side = o.side || "front";
    const ps = side === "front" ? frontPrims(c) : backPrims(c, person);
    return primsSVG(c, ps, { bleed: !!o.bleed, guides: !!o.guides, label: side === "front" ? "Xiding business card, front" : `Xiding business card, back, ${person.nameEn}` });
  }

  const ROOT = { zh: "广仁宫", en: "Guangren Palace" };

  /** 西顶文化 over its three brands. Retired on 2026-11-19: the three lines of work under them, the three pillars and the value line. */
  const BRANDS = [
    { zh: "西顶文化", en: "Xiding", level: "整体", settled: true },
    { zh: "西顶艺术", en: "Xiding Arts", level: "牌子", settled: true },
    { zh: "西顶新知", en: "Xiding Insights", level: "牌子", settled: true },
    { zh: "西顶时光", en: "Xiding Lifestyle", level: "牌子", settled: true },
  ];
  /** 西顶文化 in three words, one per brand. */
  const TAGLINE = "艺术 · 教育 · 生活方式";
  type BrandId = "arts" | "academy" | "lifestyle";
  /** The three brands, their word in the tagline, ink, fields, services and lines, as the public introduction sets them.
      Each brand has one ink: 西顶艺术 `ink-arts` (temple teal), 西顶新知 `ink-academy` (black), 西顶时光 `ink-lifestyle` (white with an ink hairline). */
  const BRAND_DETAILS: { id: BrandId; zh: string; en: string; latin: string; word: string; field: string; services: string[]; lines: string[] }[] = [
    { id: "arts", zh: "西顶艺术", en: "Xiding Arts", latin: "XIDING ARTS", word: "艺术", field: "ART / CULTURE", services: ["艺术策展", "品牌共创", "私享定制"], lines: ["以艺术连接文化，", "以创意赋能品牌，", "以体验创造价值。"] },
    { id: "academy", zh: "西顶新知", en: "Xiding Insights", latin: "XIDING INSIGHTS", word: "教育", field: "EDUCATION / LEARNING", services: ["课程研修", "战略咨询", "人才发展"], lines: ["以教育启发认知，", "以咨询推动变革，", "以人才驱动未来。"] },
    { id: "lifestyle", zh: "西顶时光", en: "Xiding Lifestyle", latin: "XIDING LIFESTYLE", word: "生活方式", field: "LIFESTYLE / MEMBERSHIP", services: ["会员生活", "品质社交", "精致体验"], lines: ["以时光沉淀价值，", "以品味连接彼此，", "以社群丰富生活。"] },
  ];
  /** What happens in the space, by brand. */
  const SCENES = [
    { brand: "西顶艺术", id: "arts", scenes: ["古琴", "艺术鉴赏", "策展"], use: "养品味" },
    { brand: "西顶新知", id: "academy", scenes: ["咨询", "培训", "落地陪跑对接"], use: "解决问题" },
    { brand: "西顶时光", id: "lifestyle", scenes: ["生日", "下午茶", "私宴"], use: "经营关系" },
  ];

  // ---------- art: one drawing model behind every generated asset ----------
  // An Art is a box and a list of primitives. The same list becomes an SVG string, a PNG (in a browser, with the web fonts)
  // or an outlined file (in the build), so every asset comes from one source and changes when that source changes.
  type AText = { t: "text"; text: string; x: number; y: number; size: number; family: Family; weight: number; spacing: number; anchor: "start" | "middle"; fill: string; opacity?: number; fit?: number };
  type ARect = { t: "rect"; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; rx?: number };
  type ACircle = { t: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number };
  type APrim = AText | ARect | ACircle;
  type Art = { name: string; label: string; group: string; fonts: "none" | "serif" | "mixed"; x: number; y: number; w: number; h: number; px: number; prims: APrim[] };


  function frameArt(name: string, label: string, group: string, s: State, f: Frame, o: MarkOptions, extra: APrim[]): Art {
    const cw = COLORWAYS[s.colorway], fg = o.ink || cw.fg, ground = o.ground || cw.bg;
    const prims: APrim[] = [];
    if (!(s.transparent || ground === "none")) { prims.push({ t: "rect", x: f.x, y: f.y, w: f.w, h: f.h, fill: ground }); }
    circlesFor(marksFor()).forEach((c) => {
      const r = radius(s, c);
      if (s.style === "ring") { prims.push({ t: "circle", cx: c.cx, cy: c.cy, r: Math.max(0.5, r - s.ring / 2), stroke: fg, sw: s.ring }); }
      else { prims.push({ t: "circle", cx: c.cx, cy: c.cy, r, fill: fg }); }
    });
    f.texts.forEach((t) => prims.push({ t: "text", text: t.text, x: t.x, y: t.y, size: t.size, family: t.family, weight: t.weight, spacing: t.spacing, anchor: t.anchor, fill: fg, fit: t.fit }));
    const hasSans = f.texts.some((t) => t.family === "sans");
    return { name, label, group, fonts: f.texts.length || extra.length ? (hasSans ? "mixed" : "serif") : "none", x: f.x, y: f.y, w: f.w, h: f.h, px: Math.round(f.w), prims: prims.concat(extra) };
  }
  function artMark(o: MarkOptions = {}): Art {
    const s = stateOf(o), cw = COLORWAYS[s.colorway];
    return frameArt(`xiding-mark-${s.colorway}-${s.style}`, `Mark, ${cw.name.toLowerCase()}`, "Marks", s, frame(s), o, []);
  }
  function artCard(o: CardOptions = {}, slug = "card"): Art {
    const c: CardState = {
      front: o.front || "teal", back: o.back || "paper", orientation: o.orientation || "landscape",
      backLayout: o.backLayout || "left",
      mark: stateOf({ style: o.style, size: o.size, ring: o.ring }),
    };
    const person: Person = { ...PEOPLE[0], ...(o.person || {}) };
    const side = o.side || "front";
    const ps = (side === "front" ? frontPrims(c) : backPrims(c, person)) as APrim[];
    const { w, h } = cardSize(c);
    return { name: `xiding-${slug}`, label: side === "front" ? "Business card, front" : `Business card, back, ${person.nameZh}`, group: "Business cards", fonts: "mixed", x: -BLEED, y: -BLEED, w: w + 2 * BLEED, h: h + 2 * BLEED, px: Math.round((w + 2 * BLEED) * 300 / 25.4), prims: ps };
  }
  function brandInks(id: BrandId, dark: boolean): { fill: string; on: string; stroke?: string } {
    if (id === "arts") { return { fill: TOKENS["brand-teal"], on: TOKENS["brand-white"] }; }
    if (id === "academy") { return dark ? { fill: TOKENS["brand-white"], on: TOKENS["surface@dark"] } : { fill: TOKENS["brand-black"], on: TOKENS["brand-white"] }; }
    return dark ? { fill: TOKENS["surface@dark"], on: TOKENS["brand-white"], stroke: TOKENS["brand-white"] } : { fill: TOKENS["brand-white"], on: TOKENS["brand-black"], stroke: TOKENS["brand-black"] };
  }
  /** The three brands as three pillars, with fixed inks, for files: each brand's word and name on its ink, the 2px base, its services under it. */
  function artPillars(theme: "light" | "dark" = "light"): Art {
    const dark = theme === "dark", ink = dark ? TOKENS["brand-white"] : TOKENS["brand-black"];
    const W = 960, M = 24, G = 24, cw = (W - 2 * M - 2 * G) / 3, top = 24, ph = 200, base = top + ph;
    const prims: APrim[] = [];
    BRAND_DETAILS.forEach((b, i) => {
      const x = M + i * (cw + G), k = brandInks(b.id, dark);
      prims.push({ t: "rect", x, y: top, w: cw, h: ph, fill: k.fill, rx: 4 });
      prims.push({ t: "rect", x, y: base - 6, w: cw, h: 6, fill: k.fill });
      if (k.stroke) { prims.push({ t: "rect", x: x + 0.5, y: top + 0.5, w: cw - 1, h: ph - 0.5, stroke: k.stroke, sw: 1, rx: 4 }); }
      prims.push({ t: "text", text: b.word, x: x + 20, y: top + 20 + 24 * 0.84, size: 24, family: "serif", weight: 600, spacing: 0.12, anchor: "start", fill: k.on });
      prims.push({ t: "text", text: b.zh, x: x + 20, y: base - 20 - 44 * 0.06, size: 44, family: "serif", weight: 700, spacing: 0.04, anchor: "start", fill: k.on });
      prims.push({ t: "text", text: b.services.join("　"), x, y: base + 2 + 12 + 16 * 0.84, size: 16, family: "serif", weight: 600, spacing: 0.04, anchor: "start", fill: ink });
    });
    prims.push({ t: "rect", x: M, y: base, w: W - 2 * M, h: 2, fill: ink });
    return { name: `xiding-pillars-${theme}`, label: `西顶艺术、西顶新知、西顶时光, for a ${theme} ground`, group: "Pillars", fonts: "serif", x: 0, y: 0, w: W, h: base + 2 + 12 + 16 + 24, px: 1920, prims };
  }
  /** A square plate for one brand: its ink, its word, its name. */
  function artPillarPlate(id: BrandId): Art {
    const b = BRAND_DETAILS.filter((q) => q.id === id)[0], k = brandInks(id, false), S = 512;
    const prims: APrim[] = [{ t: "rect", x: 0, y: 0, w: S, h: S, fill: k.fill }];
    if (k.stroke) { prims.push({ t: "rect", x: 2, y: 2, w: S - 4, h: S - 4, stroke: k.stroke, sw: 4 }); }
    prims.push({ t: "text", text: b.word, x: 48, y: 48 + 64 * 0.84, size: 64, family: "serif", weight: 600, spacing: 0.12, anchor: "start", fill: k.on });
    prims.push({ t: "text", text: b.zh, x: 48, y: S - 48 - 96 * 0.06, size: 96, family: "serif", weight: 700, spacing: 0.04, anchor: "start", fill: k.on });
    return { name: `xiding-pillar-${id}`, label: `${b.zh}，${b.word}`, group: "Pillars", fonts: "serif", x: 0, y: 0, w: S, h: S, px: 1024, prims };
  }

  type Theme = "light" | "dark";
  const themeInks = (theme: Theme) => theme === "dark"
    ? { ink: TOKENS["brand-white"], muted: TOKENS["muted@dark"], accent: TOKENS["teal-text@dark"] }
    : { ink: TOKENS["brand-black"], muted: TOKENS["muted"], accent: TOKENS["teal-text"] };
  const SITE = "xidingmiao.com";
  const STEPS = [
    ["人和内容带来", "艺术家和行业专家。"],
    ["把专家的能力", "交付给会员和合作伙伴。"],
    ["智能体之间完成", "匹配、预约与分账，", "收益回到出力的人手里。"],
  ];
  /** The introduction in one picture: one team, three brands. */
  function artArchitecture(theme: Theme = "light"): Art {
    const k = themeInks(theme), dark = theme === "dark", W = 960;
    const prims: APrim[] = [];
    const label = (text: string, y: number) => prims.push({ t: "text", text, x: 0, y, size: 14, family: "serif", weight: 600, spacing: 0.28, anchor: "start", fill: k.muted });
    label("一套班子", 14);
    prims.push({ t: "rect", x: 0.5, y: 24.5, w: W - 1, h: 63, stroke: k.ink, sw: 1, rx: 4 });
    prims.push({ t: "text", text: "西顶文化", x: W / 2, y: 65.5, size: 26, family: "serif", weight: 700, spacing: 0.12, anchor: "middle", fill: k.ink });
    const wb = (W - 48) / 3;
    BRAND_DETAILS.map((b) => [b.zh, b.services.join("　")] as const).forEach(([name, services], i) => {
      const x = i * (wb + 24);
      prims.push({ t: "rect", x: x + 0.5, y: 134.5, w: wb - 1, h: 79, stroke: k.ink, sw: 1, rx: 4 });
      prims.push({ t: "text", text: name, x: x + 20, y: 169, size: 26, family: "serif", weight: 700, spacing: 0.12, anchor: "start", fill: k.ink });
      prims.push({ t: "text", text: services, x: x + 20, y: 198, size: 15, family: "serif", weight: 600, spacing: 0.04, anchor: "start", fill: k.muted });
    });
    return { name: `xiding-intro-architecture-${theme}`, label: `一套班子, for a ${theme} ground`, group: "Intro", fonts: "serif", x: 0, y: 0, w: W, h: 224, px: 1920, prims };
  }
  /** The steps, numbered. */
  function artSteps(theme: Theme = "light"): Art {
    const k = themeInks(theme), W = 960, n = STEPS.length, w = (W - 24 * (n - 1)) / n;
    const prims: APrim[] = [];
    STEPS.forEach((lines, i) => {
      const x = i * (w + 24);
      prims.push({ t: "text", text: String(i + 1), x, y: 60, size: 72, family: "serif", weight: 700, spacing: 0, anchor: "start", fill: k.accent });
      prims.push({ t: "rect", x, y: 76, w, h: 2, fill: k.ink });
      lines.forEach((line, j) => prims.push({ t: "text", text: line, x, y: 108 + j * 28, size: 18, family: "serif", weight: 600, spacing: 0.02, anchor: "start", fill: k.ink }));
    });
    return { name: `xiding-intro-steps-${theme}`, label: `${"一二三四五六"[n - 1]}步, for a ${theme} ground`, group: "Intro", fonts: "serif", x: 0, y: 0, w: W, h: 180, px: 1920, prims };
  }
  /** The mark on a square field, for avatars and app icons. */
  function artAvatar(colorway: Colorway = "teal"): Art {
    const s = stateOf({ colorway }), cw = COLORWAYS[colorway], side = BOUNDS.bottom - BOUNDS.top + 2 * PAD;
    const prims: APrim[] = [{ t: "rect", x: CENTER.x - side / 2, y: BOUNDS.top - PAD, w: side, h: side, fill: cw.bg }];
    circlesFor(marksFor()).forEach((c) => prims.push({ t: "circle", cx: c.cx, cy: c.cy, r: c.r, fill: cw.fg }));
    return { name: `xiding-avatar-${colorway}`, label: `Avatar, ${cw.name.toLowerCase()}`, group: "Avatars", fonts: "none", x: CENTER.x - side / 2, y: BOUNDS.top - PAD, w: side, h: side, px: 1024, prims };
  }

  const f2 = (n: number) => (Math.round(n * 1000) / 1000).toString();
  /** An Art as an SVG string with live text (the page must have the two web fonts). */
  function toSVG(a: Art): string {
    const body = a.prims.map((p) => {
      if (p.t === "rect") {
        return `<rect x="${f2(p.x)}" y="${f2(p.y)}" width="${f2(p.w)}" height="${f2(p.h)}"${p.rx ? ` rx="${f2(p.rx)}"` : ""} fill="${p.fill || "none"}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${f2(p.sw || 1)}"` : ""}/>`;
      }
      if (p.t === "circle") {
        return p.stroke
          ? `<circle cx="${f2(p.cx)}" cy="${f2(p.cy)}" r="${f2(p.r)}" fill="none" stroke="${p.stroke}" stroke-width="${f2(p.sw == null ? 0.1 : p.sw)}"/>`
          : `<circle cx="${f2(p.cx)}" cy="${f2(p.cy)}" r="${f2(p.r)}" fill="${p.fill}"/>`;
      }
      const x = p.anchor === "middle" && !p.fit ? p.x + (p.spacing * p.size) / 2 : p.x;
      const sp = p.fit ? ` textLength="${f2(p.fit)}" lengthAdjust="spacing"` : ` letter-spacing="${p.spacing}em"`;
      return `<text x="${f2(x)}" y="${f2(p.y)}" font-family="${fam(p.family)}" font-size="${f2(p.size)}" font-weight="${p.weight}"${sp} text-anchor="${p.anchor}" fill="${p.fill}"${p.opacity != null && p.opacity < 1 ? ` fill-opacity="${p.opacity}"` : ""}>${esc(p.text)}</text>`;
    }).join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(a.x)} ${f2(a.y)} ${f2(a.w)} ${f2(a.h)}" role="img" aria-label="${esc(a.label)}">\n<title>${esc(a.label)}</title>\n${body}\n</svg>\n`;
  }
  /** An Art as a PNG, drawn on a canvas with the page's own fonts. Browser only. */
  async function toPNG(a: Art, widthPx?: number): Promise<Blob> {
    const k = (widthPx || a.px) / a.w;
    const cv = document.createElement("canvas");
    cv.width = Math.round(a.w * k); cv.height = Math.round(a.h * k);
    const ctx = cv.getContext("2d") as CanvasRenderingContext2D;
    ctx.setTransform(k, 0, 0, k, -a.x * k, -a.y * k);
    for (const p of a.prims) {
      if (p.t === "rect") {
        ctx.beginPath();
        const rx = p.rx || 0;
        if (rx && (ctx as any).roundRect) { (ctx as any).roundRect(p.x, p.y, p.w, p.h, rx); } else { ctx.rect(p.x, p.y, p.w, p.h); }
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw || 1; ctx.stroke(); }
        continue;
      }
      if (p.t === "circle") {
        ctx.beginPath(); ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
        if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw == null ? 0.1 : p.sw; ctx.stroke(); }
        else { ctx.fillStyle = p.fill || TOKENS["brand-black"]; ctx.fill(); }
        continue;
      }
      // Fonts are measured at 100px and scaled, so sub-pixel sizes (millimetre cards) stay exact.
      const font = `${p.weight} 100px ${familyOf(p.family)}`;
      try { await (document as any).fonts.load(font, p.text); } catch (e) { /* fall back to the system font */ }
      const u = p.size / 100, chars = Array.from(p.text);
      ctx.font = font;
      const ws = chars.map((ch) => ctx.measureText(ch).width * u);
      const natural = ws.reduce((s, v) => s + v, 0);
      const gap = p.fit && chars.length > 1 ? (p.fit - natural) / (chars.length - 1) : p.spacing * p.size;
      const total = natural + gap * (chars.length - 1);
      let x = p.anchor === "middle" ? p.x - total / 2 : p.x;
      ctx.save();
      ctx.globalAlpha = p.opacity == null ? 1 : p.opacity;
      ctx.fillStyle = p.fill; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      chars.forEach((ch, i) => {
        ctx.save(); ctx.translate(x, p.y); ctx.scale(u, u); ctx.fillText(ch, 0, 0); ctx.restore();
        x += ws[i] + gap;
      });
      ctx.restore();
    }
    return new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("PNG encoding failed"))), "image/png"));
  }
  /** The whole kit: every asset this system generates, in display order. */
  function kit(): Art[] {
    const out: Art[] = [];
    out.push(artPillars("light"), artPillars("dark"));
    BRAND_DETAILS.forEach((b) => out.push(artPillarPlate(b.id)));
    out.push(artArchitecture("light"), artArchitecture("dark"), artSteps("light"), artSteps("dark"));
    (["teal", "night", "ink"] as Colorway[]).forEach((c) => out.push(artAvatar(c)));
    PEOPLE.forEach((p, i) => out.push(artCard({ side: "back", person: p }, "card-back-" + (i + 1))));
    // What each asset needs to be drawn exactly: no type, the serif alone, or both faces.
    out.forEach((a) => {
      const texts = a.prims.filter((p) => p.t === "text") as AText[];
      a.fonts = !texts.length ? "none" : texts.some((p) => p.family === "sans") ? "mixed" : "serif";
    });
    return out;
  }


  // ---------- 散点 scatter: the mark's own 40 dots, let loose ----------
  interface Rect { x: number; y: number; w: number; h: number }
  interface ScatterOptions {
    width: number; height: number;
    /** Where the mark would stand, and how tall, in px of the drawing. */
    x: number; y: number; size: number;
    /** 0 keeps the mark; 1 lets the far dots travel about one mark-height. */
    spread?: number;
    /** Share of the mark, from the trailing side, that stays exactly in place. Default 0.5. */
    hold?: number;
    /** Direction of the drift in degrees: 0 to the right, 90 down. */
    angle?: number;
    /** Extra dots further along the drift, smaller than the mark's own. */
    strays?: number;
    seed?: number;
    /** A flat field: dots inside it take fieldInk, outside it take ink. */
    field?: Rect; fieldFill?: string;
    ink?: string; fieldInk?: string;
    /** Each dot drifts slowly back and forth (CSS class xd-breathe). */
    breathe?: boolean;
    /** Boxes the drifting dots must not land in: the words of the composition. */
    avoid?: Rect[];
    title?: string;
  }
  function rng(seed: number): () => number {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  /** The mark's dots, carried off by a wind: the leading side travels furthest, a few strays go on ahead.
      Returns SVG. Dots that land inside `field` are drawn in fieldInk, the rest in ink, so a dot that
      leaves the field changes colour at its edge. */
  function scatter(o: ScatterOptions): string {
    const rand = rng(o.seed ?? 7);
    const hold = Math.min(0.9, Math.max(0, o.hold ?? 0.5));
    const spread = o.spread ?? 0.5, ang = ((o.angle ?? -20) * Math.PI) / 180;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const k = o.size / (BOUNDS.bottom - BOUNDS.top);
    const cs = circlesFor(marksFor());
    const proj = cs.map((c) => (c.cx - CENTER.x) * ux + (c.cy - CENTER.y) * uy);
    const pmin = Math.min(...proj), pmax = Math.max(...proj);
    type Dot = { x: number; y: number; r: number; fx: number; fy: number; t: number; free: boolean };
    const dots: Dot[] = cs.map((c, i) => {
      // The trailing part of the mark holds; past the hold line the dots are carried off, further the further ahead they sit.
      const lead = spread > 0 ? Math.max(0, ((proj[i] - pmin) / (pmax - pmin || 1) - hold) / (1 - hold)) : 0;
      const d = spread * o.size * Math.pow(lead, 1.8) * (0.6 + 0.8 * rand());
      const side = (rand() - 0.5) * spread * o.size * 0.22 * lead, r = c.r * k;
      return {
        x: o.x + (c.cx - BOUNDS.left) * k + ux * d - uy * side,
        y: o.y + (c.cy - BOUNDS.top) * k + uy * d + ux * side,
        r, fx: lead > 0 ? (rand() - 0.5) * r * 2.4 * Math.min(1, lead * 3) : 0, fy: lead > 0 ? (rand() - 0.5) * r * 2.4 * Math.min(1, lead * 3) : 0, t: 5 + rand() * 5, free: lead > 0,
      };
    });
    const cx0 = o.x + (CENTER.x - BOUNDS.left) * k, cy0 = o.y + (CENTER.y - BOUNDS.top) * k, r = R * k;
    for (let i = 0; i < (o.strays ?? 0); i++) {
      const d = o.size * (0.55 + spread * (0.4 + rand() * 1.1));
      const side = (rand() - 0.5) * o.size * 0.9;
      dots.push({ x: cx0 + ux * d - uy * side, y: cy0 + uy * d + ux * side, r: r * (0.35 + rand() * 0.6),
        fx: (rand() - 0.5) * r * 3, fy: (rand() - 0.5) * r * 3, t: 6 + rand() * 6, free: true });
    }
    // A dot that has drifted never settles on a word: those whose breathing reach touches an avoided box are left out.
    const clear = (d: Dot) => !(o.avoid ?? []).some((b) => {
      const m = d.r + Math.max(Math.abs(d.fx), Math.abs(d.fy)) + 4;
      return d.x > b.x - m && d.x < b.x + b.w + m && d.y > b.y - m && d.y < b.y + b.h + m;
    });
    const kept = dots.filter((d) => !d.free || clear(d));
    dots.length = 0; dots.push(...kept);
    const ink = o.ink ?? "currentColor", fieldInk = o.fieldInk ?? TOKENS["brand-white"];
    const id = "xds" + (o.seed ?? 7) + "-" + Math.round(o.width) + "-" + Math.round(o.height);
    const circles = (fill: string) => dots.map((d, i) =>
      `<circle cx="${fmt(d.x)}" cy="${fmt(d.y)}" r="${fmt(d.r)}" fill="${fill}" style="--fx:${fmt(d.fx)}px;--fy:${fmt(d.fy)}px;--t:${fmt(d.t)}s;--d:${i * 18}ms"/>`).join("");
    const f = o.field;
    let body: string;
    if (f) {
      body = `<defs><clipPath id="${id}-in"><rect x="${fmt(f.x)}" y="${fmt(f.y)}" width="${fmt(f.w)}" height="${fmt(f.h)}"/></clipPath>` +
        `<clipPath id="${id}-out"><path clip-rule="evenodd" d="M-9999 -9999H9999V9999H-9999Z M${fmt(f.x)} ${fmt(f.y)}h${fmt(f.w)}v${fmt(f.h)}h${fmt(-f.w)}Z"/></clipPath></defs>` +
        `<rect x="${fmt(f.x)}" y="${fmt(f.y)}" width="${fmt(f.w)}" height="${fmt(f.h)}" fill="${o.fieldFill ?? COLORWAYS.teal.bg}"/>` +
        `<g clip-path="url(#${id}-out)">${circles(ink)}</g><g clip-path="url(#${id}-in)">${circles(fieldInk)}</g>`;
    } else body = `<g>${circles(ink)}</g>`;
    const label = o.title ? ` role="img" aria-label="${esc(o.title)}"` : ` aria-hidden="true"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(o.width)} ${fmt(o.height)}" width="${fmt(o.width)}" height="${fmt(o.height)}" class="xd-scatter${o.breathe ? " xd-breathe" : ""}"${label}>${body}</svg>`;
  }

  /** Replaces the people on the cards (Xiding.PEOPLE keeps its identity, so kit() and card() follow). */
  function setPeople(list: Partial<Person>[]): void {
    const base = PEOPLE[0] ?? { nameZh: "", nameEn: "", titleZh: "", titleEn: "", phone: "", email: "", web: "", address: ADDRESS };
    PEOPLE.splice(0, PEOPLE.length, ...list.map((p) => ({ ...base, ...p })));
  }

  /** Lets every mark under `scope` assemble once, dot by dot, top row first. Sets --d (its delay) on each
      circle for bundle.css; with reduced motion the CSS shows the dots in place. */
  function assemble(scope: ParentNode, stagger = 22): void {
    scope.querySelectorAll("svg").forEach((svg) => {
      const cs = Array.from(svg.querySelectorAll("circle"));
      cs.map((c, i) => ({ c, i, y: Number(c.getAttribute("cy")), x: Number(c.getAttribute("cx")) }))
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .forEach((o, n) => o.c.style.setProperty("--d", `${n * stagger}ms`));
      svg.classList.add("xd-assemble");
    });
  }

  root.Xiding = {
    version: "1.8.0",
    ROOT, BRANDS, BRAND_DETAILS, TAGLINE, SCENES, STEPS, SITE,
    kit, toSVG, toPNG,
    art: { mark: artMark, card: artCard, pillars: artPillars, pillarPlate: artPillarPlate, architecture: artArchitecture, steps: artSteps, avatar: artAvatar },
    R, CENTER, BOUNDS, PAD, COLORWAYS, STYLE_NAMES, PRESETS, PEOPLE, ADDRESS,
    /** The radius most of the mark's circles share. */
    radius: () => R,
    /** A token's value from design-system/tokens.json (a colour's dark value: "<name>@dark"). */
    token: (name: TokenName): string => TOKENS[name],
    points: () => marksFor(),
    circles: () => circlesFor(marksFor()).map((c) => ({ id: c.mark.id, cx: c.cx, cy: c.cy, r: c.r })),
    mark, brandRow, card, assemble, scatter, setPeople,
  };
})(typeof window !== "undefined" ? window : globalThis);
