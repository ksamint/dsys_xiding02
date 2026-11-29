/* 资产合集 · the collection: every logo asset that is approved and ready to use, in one place. Two kinds:
   - the regular uses the owner adopted on 组合画布 (品牌手册 · 常规用法), as design-system/logo.json records them
     (`usage`, `combinations`), each as a file cropped to its clear space, with and without its field;
   - the logo files of design-system/assets/Logos, the approved colourway and style pairs and the avatar (logo.md L2, L3),
     as the exact files.
   Decisions made in the editor since the last apply are shown apart, as adopted but not yet in the standard. */
import type { CanvasApi } from "./canvas";
import type { Combo } from "./combo";
import type { Decision } from "./standards";

export interface LogoFile { name: string; id: string; variant: string; type: string; svg?: string; png?: string }
interface Ctx {
  api: CanvasApi;
  logo: { version: number; adopted: string; combinations: unknown[]; usage: Record<string, Decision> };
  files: LogoFile[];
  save(name: string, blob: Blob): Promise<void>;
  status(msg: string): void;
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isCombo = (v: unknown): v is Combo => { const c = v as Partial<Combo> | null; return !!c && typeof c.std === "string" && Array.isArray(c.elems); };
const dataURL = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const sameGeometry = (a: Combo, b: Combo): boolean => {
  const g = (c: Combo): string => JSON.stringify(c.elems.map((e) => [e.kind, e.ink, Math.round(e.x), Math.round(e.y), Math.round(e.h)]));
  return g(a) === g(b) && a.ground === b.ground;
};

/** A PNG of an SVG, its long side 2400 px. */
async function png(svg: string, w: number, h: number): Promise<Blob> {
  const k = 2400 / Math.max(w, h), img = new Image();
  img.src = dataURL(svg);
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext("2d")?.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("no png"))), "image/png"));
}

export function mountCollection(ctx: Ctx): { render(): void } {
  const found = document.getElementById("view-assets");
  if (!found) return { render: () => undefined };
  const box: HTMLElement = found;
  const official = ctx.logo.combinations.filter(isCombo);
  const tiles = new Map<string, { svg: string; w: number; h: number; tall: number; file: string }>();

  function tile(key: string, c: Combo, field: boolean, label: string): string {
    const out = ctx.api.svgOf(c, field), file = `xiding-${c.std ?? "combo"}-${c.elems[0]?.ink ?? "ink"}${field ? `-on-${c.ground}` : "-transparent"}`;
    tiles.set(key, { ...out, file });
    return `<figure class="as-tile"><div class="as-tile__art${field ? "" : " as-tile__art--clear"}"><img src="${dataURL(out.svg)}" alt="${esc(c.name)} · ${esc(label)}"></div>
<figcaption><b>${esc(label)}</b><span>${file}.svg · ${Math.round(out.w)} × ${Math.round(out.h)}</span>
<span class="as-tile__act"><button type="button" class="xd-btn" data-save="${key}" data-fmt="svg">SVG</button><button type="button" class="xd-btn" data-save="${key}" data-fmt="png">PNG</button></span></figcaption></figure>`;
  }

  function render(): void {
    tiles.clear();
    const live = ctx.api.getUsage(), working = ctx.api.getCombos();
    const adopted = ctx.api.standards.filter((d) => ctx.logo.usage[d.id] === "adopt");
    const uses = adopted.map((d) => {
      const c = official.find((k) => k.std === d.id);
      if (!c) return "";
      const ink = ctx.api.inkName(c.elems[0]?.ink ?? "teal"), ground = ctx.api.inkName(c.ground);
      const t = ctx.api.svgOf(c).tall;
      const min = `最小：点阵 9.5 mm / 24 px 高${t > 1.001 ? `，整体高 ${(Math.round(95 * t) / 10).toFixed(1)} mm / ${Math.ceil(24 * t)} px` : ""}（L4.3）`;
      return `<article class="as-use"><header><h3>${esc(d.name)} <small>${esc(d.en)}</small></h3><p>${esc(d.scope)}</p><p class="xd-hint">${esc(min)}</p></header>
<div class="as-tiles">${tile(`${d.id}:f`, c, true, `${ink} · ${ground}底`)}${tile(`${d.id}:t`, c, false, `${ink} · 无底色`)}</div></article>`;
    }).join("");
    // decided in the editor but not yet applied to logo.json: adopted, or adjusted, since the last apply
    const pending = ctx.api.standards.filter((d) => live[d.id] === "adopt").map((d) => {
      const now = working.find((k) => k.std === d.id) ?? d.build(), was = official.find((k) => k.std === d.id);
      if (ctx.logo.usage[d.id] === "adopt" && was && sameGeometry(now, was)) return "";
      return `<article class="as-use as-use--pending"><header><h3>${esc(d.name)} <small>已采用 · 待收入标准</small></h3>
<p class="xd-hint">${was ? "在组合画布里改过，" : ""}保存为最新后，由代理收入 design-system/logo.json，这里才算正式资产。</p></header>
<div class="as-tiles">${tile(`${d.id}:p`, now, true, "待收入的版本")}</div></article>`;
    }).join("");
    const files = ctx.files.map((f, i) => {
      const src = f.svg ? dataURL(f.svg) : `data:image/png;base64,${f.png ?? ""}`;
      return `<figure class="as-tile"><div class="as-tile__art as-tile__art--clear"><img src="${src}" alt="${esc(f.id)}"></div>
<figcaption><b><code>${esc(f.id)}</code></b><span>${esc(f.name)}</span><span class="as-tile__act"><button type="button" class="xd-btn" data-file="${i}">${f.svg ? "SVG" : "PNG"}</button></span></figcaption></figure>`;
    }).join("");
    box.innerHTML = `<div class="as">
<header class="as-head"><h2>资产合集 <small>Approved, ready to use</small></h2>
<p>现行标准 v${ctx.logo.version} · ${esc(ctx.logo.adopted)}，读自 <code>design-system/logo.json</code> 与 <code>design-system/assets/Logos</code>。这里的每一个都已批准，可以直接用；组合文件已含标识留白（L4.1、L4.2）。</p></header>
<section><h2 class="as-sec">常规用法 · 已采用 <small>Adopted regular uses</small></h2>${uses || `<p class="xd-hint">还没有收入标准的常规用法。</p>`}</section>
${pending ? `<section><h2 class="as-sec">已采用 · 待收入标准 <small>Adopted, not yet applied</small></h2>${pending}</section>` : ""}
<section><h2 class="as-sec">标识文件 <small>The logo files · logo.md L2, L3</small></h2><div class="as-tiles as-tiles--files">${files}</div></section>
</div>`;
  }

  box.addEventListener("click", (ev) => {
    const b = (ev.target as Element).closest<HTMLButtonElement>("button");
    if (!b) return;
    const key = b.dataset["save"], fi = b.dataset["file"];
    if (key) {
      const t = tiles.get(key);
      if (!t) return;
      if (b.dataset["fmt"] === "png") void png(t.svg, t.w, t.h).then((blob) => ctx.save(`${t.file}.png`, blob), () => ctx.status("PNG 没有生成成功"));
      else void ctx.save(`${t.file}.svg`, new Blob([t.svg], { type: "image/svg+xml" }));
    } else if (fi !== undefined) {
      const f = ctx.files[Number(fi)];
      if (!f) return;
      const blob = f.svg ? new Blob([f.svg], { type: "image/svg+xml" }) : new Blob([Uint8Array.from(atob(f.png ?? ""), (ch) => ch.charCodeAt(0))], { type: "image/png" });
      void ctx.save(f.name, blob);
    }
  });
  document.addEventListener("xd-usage", () => { if (!box.hidden) render(); });
  return { render };
}
