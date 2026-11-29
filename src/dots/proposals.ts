/* 提案 · the proposals for the mark, on two pages: 干净版 (each version alone, nothing added) and 偏移参考 (each over the
   version it comes from, red underneath, with its moves and ratios). Every version is built by the engine from the
   master in design-system/logo.json, so nothing here holds its own copy of the points; a version becomes the master
   only when the owner opens it in 点阵, saves it as latest and it is applied (logo.md L1.6). */
import { type Engine, type Mark, PHI, balance, circlesOf, columnLevels, goldenBox, goldenColumns, goldenRows, inkOf, rowLevels } from "./geometry";
import { dotSVG } from "./style";
import { TOKENS } from "../shared/tokens";

export interface Proposal { id: string; name: string; en: string; base: string | null; note: string; build(e: Engine, master: readonly Mark[], axis: number): Mark[] }

const snap = (e: Engine, ms: readonly Mark[]): Mark[] => e.snap(ms, 0.01);
const bal = (e: Engine, m: readonly Mark[], axis: number): Mark[] => balance(e, m, axis);
export const PROPOSALS: Proposal[] = [
  { id: "master", name: "现行标准", en: "Master now", base: "old", note: "design-system/logo.json", build: (_e, m) => m.map((x) => ({ ...x })) },
  { id: "old", name: "旧版 · 停用", en: "Old · do not use", base: null, note: "已停用，只作参照，不得使用", build: (_e, m) => m.map((x) => ({ ...x })) },
  { id: "balanced", name: "均衡稿", en: "Balanced", base: "master", note: "上下、左右对称，重心在墨框中心", build: bal },
  { id: "golden-rows", name: "A 黄金节奏", en: "Rows 1 : φ : φ²", base: "balanced", note: "行距 1 : φ : φ²，首末行不动", build: (e, m, a) => snap(e, goldenRows(e, bal(e, m, a))) },
  { id: "golden-columns", name: "B 黄金列", en: "Columns φ, aligned", base: "balanced", note: "中行外距 : 内距 = φ，各列上下贯通", build: (e, m, a) => snap(e, goldenColumns(e, bal(e, m, a))) },
  { id: "golden-box", name: "C 黄金外框", en: "Ink box φ", base: "balanced", note: "墨框高 : 宽 = φ，点的大小不变", build: (e, m, a) => snap(e, goldenBox(e, bal(e, m, a), a)) },
  { id: "recommended", name: "B+C 推荐稿", en: "Recommended", base: "balanced", note: "黄金列与黄金外框：最大移动约 13 u", build: (e, m, a) => snap(e, goldenBox(e, goldenColumns(e, bal(e, m, a)), a)) },
  { id: "golden-all", name: "A+B+C 黄金稿", en: "Golden throughout", base: "balanced", note: "行、列与外框都用 φ", build: (e, m, a) => snap(e, goldenBox(e, goldenColumns(e, goldenRows(e, bal(e, m, a))), a)) },
];

const f = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d);
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** The figures the offsets page states for a version. */
export function facts(ms: readonly Mark[], base: readonly Mark[] | null, master: readonly Mark[]): { hw: number; gaps: number[]; midRatio: number; fromBase: number; fromMaster: number } {
  const [l, t, r, b] = inkOf(ms), ys = rowLevels(ms), mid = columnLevels(ms, 1);
  const move = (o: readonly Mark[]): number => Math.max(0, ...ms.map((m, i) => { const n = o[i]; return n ? Math.hypot(m.x - n.x, m.y - n.y) : 0; }));
  return {
    hw: (b - t) / (r - l), gaps: ys.slice(1).map((y, k) => y - (ys[k] ?? y)),
    midRatio: ((mid[1] ?? 0) - (mid[0] ?? 0)) / ((mid[2] ?? 0) - (mid[1] ?? 0)),
    fromBase: base ? move(base) : 0, fromMaster: move(master),
  };
}

interface Ctx {
  engine(): Engine; master: readonly Mark[]; axis: number;
  /** The version the dots replaced (logo.json retired), which the proposals were made from; none before a change. */
  old: readonly Mark[] | null;
  /** The field and the dots, as CSS colours, and the frame (the ink box and its clear space). */
  colours(): { bg: string; fg: string; bgHex: string; fgHex: string }; frame: { x: number; y: number; w: number; h: number };
  open(ms: Mark[], name: string): void; save(name: string, blob: Blob): Promise<void>; status(msg: string): void;
}

export function mountProposals(ctx: Ctx): { render(): void } {
  const box = document.getElementById("view-proposals") as HTMLElement | null;
  if (!box) return { render: () => undefined };
  const root: HTMLElement = box;
  let page: "clean" | "offsets" = "clean";
  try { if (localStorage.getItem("xd-proposals-page") === "offsets") page = "offsets"; } catch { /* ignore */ }
  const shown = (): Proposal[] => PROPOSALS.filter((p) => p.id !== "old" || ctx.old);
  const same = (a: readonly Mark[], b: readonly Mark[]): boolean => a.length === b.length && a.every((m, i) => { const n = b[i]; return !!n && Math.abs(m.x - n.x) < 0.005 && Math.abs(m.y - n.y) < 0.005 && Math.abs(m.r - n.r) < 0.005 && Math.abs(m.half - n.half) < 0.005; });
  const built = (): Map<string, Mark[]> => {
    // the proposals start from the version they were made from: the old one, once the master has moved on
    const e = ctx.engine(), out = new Map<string, Mark[]>(), from = ctx.old ?? ctx.master;
    for (const p of shown()) out.set(p.id, p.id === "master" ? ctx.master.map((x) => ({ ...x })) : p.build(e, from, ctx.axis));
    return out;
  };
  const { x: FX, y: FY, w: FW, h: FH } = ctx.frame;
  /** One version as an SVG: the field, then (offsets only) the base in red underneath, then the dots. */
  function art(ms: readonly Mark[], base: readonly Mark[] | null, cw: { bg: string; fg: string }, offsets: boolean): string {
    const under = offsets && base ? base.filter((m) => m.alive).flatMap((m) => circlesOf(m).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(m.r)}" fill="${TOKENS["vi-red"]}" opacity=".55"/>`)).join("") : "";
    const rows = offsets && base ? rowLevels(base).map((y) => `<path d="M${FX} ${f(y)}H${FX + FW}" stroke="${TOKENS["vi-red"]}" stroke-width="2" stroke-dasharray="10 8" opacity=".8"/>`).join("") + rowLevels(ms).map((y) => `<path d="M${FX} ${f(y)}H${FX + FW}" stroke="${cw.fg}" stroke-width="1.5" opacity=".45"/>`).join("") : "";
    const dots = ms.filter((m) => m.alive).flatMap((m) => circlesOf(m).map(([x, y]) => dotSVG(x, y, m.r, "dot", cw.fg, { ring: 6, point: 4 }))).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FX} ${FY} ${FW} ${FH}" role="img"><rect x="${FX}" y="${FY}" width="${FW}" height="${FH}" fill="${cw.bg}"/>${rows}${under}${dots}</svg>`;
  }
  function render(): void {
    const all = built(), cw = ctx.colours(), offsets = page === "offsets";
    const cards = shown().map((p) => {
      const ms = all.get(p.id) ?? [], base = p.base ? all.get(p.base) ?? null : null;
      const adopted = p.id !== "master" && p.id !== "old" && same(ms, ctx.master);
      const k = facts(ms, base, ctx.master);
      const figures = offsets ? `<dl class="pp-facts"><dt>高 : 宽</dt><dd>${f(k.hw, 4)}${Math.abs(k.hw - PHI) < 0.0005 ? " = φ" : ""}</dd>
<dt>行距</dt><dd>${k.gaps.map((g) => f(g, 1)).join(" · ")}</dd><dt>中行外距 : 内距</dt><dd>${f(k.midRatio, 3)}${Math.abs(k.midRatio - PHI) < 0.0005 ? " = φ" : ""}</dd>
<dt>最大移动</dt><dd>${p.base && p.base !== "master" ? `对${esc(PROPOSALS.find((q) => q.id === p.base)?.name ?? "")} ${f(k.fromBase, 1)} u · ` : ""}对现行标准 ${f(k.fromMaster, 1)} u</dd></dl>` : "";
      return `<li class="pp-card${p.id === "old" ? " pp-card--old" : ""}" data-proposal="${p.id}"><div class="pp-art">${art(ms, base, cw, offsets)}</div>
<div class="pp-cap"><b>${esc(p.name)}${adopted ? ` <span class="pp-tag pp-tag--on">已采用 · 现行标准</span>` : ""}${p.id === "old" ? ` <span class="pp-tag pp-tag--off">停用</span>` : ""}</b><small>${esc(p.en)}</small>${offsets ? `<p>${esc(p.note)}${base ? `；<span class="pp-red">红</span> = ${esc(PROPOSALS.find((q) => q.id === p.base)?.name ?? "")}` : ""}</p>${figures}` : ""}
${p.id === "master" || p.id === "old" || adopted ? "" : `<button type="button" class="xd-btn" data-open="${p.id}">在点阵中打开</button>`}</div></li>`;
    }).join("");
    root.innerHTML = `<div class="pp">
<header class="pp-head"><h2>提案 <small>Proposals</small></h2>
<div class="dt-grp" role="tablist" aria-label="页面"><button type="button" class="dt-tb" role="tab" data-page="clean" aria-selected="${!offsets}" aria-pressed="${!offsets}">干净版 <small>Clean</small></button><button type="button" class="dt-tb" role="tab" data-page="offsets" aria-selected="${offsets}" aria-pressed="${offsets}">偏移参考 <small>Offsets</small></button></div>
<button type="button" class="xd-btn" id="pp-save">保存本页 SVG</button></header>
<p class="xd-hint">${offsets ? "每一稿叠在它所来自的版本上：红色是原来的位置，红虚线是原来的行，细线是新的行；数值由引擎从现行标准算出。" : "每一稿单独显示，不加偏移、参考线或数值。配色跟随「点阵」的配色。"}「在点阵中打开」把这一稿载入点阵，可再调整、保存为最新。</p>
<ol class="pp-grid">${cards}</ol></div>`;
  }
  /** The page as one SVG: the cards in a grid of three, names under each, colours resolved for a file. */
  function sheet(): string {
    const all = built(), c0 = ctx.colours(), cw = { bg: c0.bgHex, fg: c0.fgHex }, offsets = page === "offsets";
    const pw = 360, ph = (pw * FH) / FW, gap = 60, capH = offsets ? 120 : 70, cols = 3;
    const cells = shown().map((p, i) => {
      const ms = all.get(p.id) ?? [], base = p.base ? all.get(p.base) ?? null : null, k = facts(ms, base, ctx.master);
      const x = (i % cols) * (pw + gap), y = Math.floor(i / cols) * (ph + capH + gap);
      const inner = art(ms, base, cw, offsets).replace("<svg ", `<svg x="0" y="0" width="${pw}" height="${f(ph)}" `);
      const lines = offsets ? [`高 : 宽 ${f(k.hw, 4)} · 中行外距 : 内距 ${f(k.midRatio, 3)}`, `行距 ${k.gaps.map((g) => f(g, 1)).join(" · ")}`, `最大移动 ${p.base && p.base !== "master" ? `${f(k.fromBase, 1)} u（对${PROPOSALS.find((q) => q.id === p.base)?.name ?? ""}）· ` : ""}${f(k.fromMaster, 1)} u（对现行标准）`] : [];
      return `<g transform="translate(${x} ${f(y)})">${inner}<text x="0" y="${f(ph + 34)}" font-family="Noto Serif SC, serif" font-weight="700" font-size="24" fill="${TOKENS["brand-black"]}">${esc(p.name)}</text><text x="0" y="${f(ph + 58)}" font-family="Helvetica, Arial, sans-serif" font-size="15" fill="${TOKENS["muted"]}">${esc(p.en)}</text>${lines.map((t, j) => `<text x="0" y="${f(ph + 82 + j * 20)}" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="${TOKENS["muted"]}">${esc(t)}</text>`).join("")}</g>`;
    }).join("");
    const rowsN = Math.ceil(shown().length / cols), w = cols * pw + (cols - 1) * gap + 80, h = rowsN * (ph + capH + gap) + 60;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(w)}" height="${f(h)}" viewBox="-40 -40 ${f(w)} ${f(h)}"><title>西顶点阵 · 提案 · ${offsets ? "偏移参考" : "干净版"}</title><rect x="-40" y="-40" width="${f(w)}" height="${f(h)}" fill="${TOKENS["paper"]}"/>${cells}</svg>\n`;
  }
  root.addEventListener("click", (ev) => {
    const b = (ev.target as Element).closest<HTMLButtonElement>("button");
    if (!b) return;
    if (b.dataset["page"]) { page = b.dataset["page"] === "offsets" ? "offsets" : "clean"; try { localStorage.setItem("xd-proposals-page", page); } catch { /* ignore */ } render(); return; }
    if (b.id === "pp-save") { void ctx.save(`xiding-proposals-${page === "offsets" ? "offsets" : "clean"}.svg`, new Blob([sheet()], { type: "image/svg+xml" })); return; }
    const id = b.dataset["open"], p = PROPOSALS.find((q) => q.id === id);
    if (p) ctx.open(built().get(p.id) ?? [], p.name);
  });
  return { render };
}
