// Builds 西顶点阵, the dot editor: one self-contained page with the Rust geometry engine (src/dots/engine, compiled to
// WebAssembly and inlined), the TypeScript UI (src/dots/main.ts) and its three sources: the designer's vector (the
// VI), fitted onto the master, which is read from the one source, design-system/logo.json.
// Usage: tsx scripts/dots.ts [--out dist/dots/index.html] [--artifact <file>]
//   --artifact writes the page without its document skeleton (the claude.ai viewer adds one), for publishing.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { loadTokens, toCSS } from "../tools/tokens";
import { sources } from "../src/dots/sources";
import { derive, readLogo } from "../tools/logo";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DS = join(ROOT, "design-system");
const args = process.argv.slice(2);
const opt = (name: string): string | undefined => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const out = opt("--out") ?? join(ROOT, "dist/dots/index.html");
const artifact = opt("--artifact");
const must = (c: unknown, what: string): void => { if (!c) throw new Error(`dots: ${what}`); };

const git = (...a: string[]): string => {
  try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; }
};
const repo = ((): string => { const m = /([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/.exec(git("remote", "get-url", "origin")); return m ? `${m[1]}/${m[2]}` : ""; })();

// the engine
const manifest = join(ROOT, "src/dots/engine/Cargo.toml");
execFileSync("cargo", ["build", "--quiet", "--release", "--target", "wasm32-unknown-unknown", "--manifest-path", manifest], { stdio: "inherit" });
const wasmFile = join(ROOT, "src/dots/engine/target/wasm32-unknown-unknown/release/xd_dots.wasm");
must(existsSync(wasmFile), "the wasm build left no xd_dots.wasm");
const wasm = readFileSync(wasmFile);
must(wasm.subarray(0, 4).toString("hex") === "0061736d", "xd_dots.wasm is not a WebAssembly module");

// the sources: the one source of the mark, design-system/logo.json, and the designer's vector fitted onto it
const logo = readLogo(), drawn = derive(logo);
const src = sources(readFileSync(join(ROOT, "brand/xiding-guangren-vi/brand-assets/logo-lockup-teal.svg"), "utf8"), logo.marks, logo.retired?.[0]?.marks);

// the VI's lockup as the design system keeps it (written from the VI and logo.json by npm run logo:apply): the master's
// 40 dots, then the Latin name (20 outlines) and 西頂廣仁宮 (22 outlines, 西頂 first), all in one set of units
const lockup = readFileSync(join(DS, "assets/Temple/xiding-temple-lockup-teal.svg"), "utf8");
const outlines = [...lockup.matchAll(/<path\b[^>]*\/>/g)].map((m) => m[0].replace(/\s(?:fill|fill-opacity|fill-rule)="[^"]*"/g, ""));
must(outlines.length === 42, `the temple lockup should have 42 outlines, found ${outlines.length}`);
const latin = outlines.slice(0, 20), calligraphy = outlines.slice(20);
const dots = [...lockup.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])] as const);
must(dots.length === drawn.circles.length, `the temple lockup should draw the mark's ${drawn.circles.length} dots, found ${dots.length}`);
const lockupDots = [Math.min(...dots.map(([x, , r]) => x - r)), Math.min(...dots.map(([, y, r]) => y - r)), Math.max(...dots.map(([x, , r]) => x + r)), Math.max(...dots.map(([, y, r]) => y + r))];
const tokens = loadTokens(join(DS, "tokens.json"));
// the approved logo files, exactly as design-system/assets/Logos holds them, for the collection (资产合集)
const index = JSON.parse(readFileSync(join(DS, "design-system.json"), "utf8")) as { assetGroups: Record<string, { order: string[]; files: Record<string, { name: string; id: string; variant?: string; type: string }> }> };
const logos = index.assetGroups["Logos"];
must(!!logos, "design-system.json has no Logos group");
const files = (logos?.order ?? []).map((n) => {
  const f = logos?.files[n], path = join(DS, "assets/Logos", n);
  must(!!f && existsSync(path), `Logos/${n} is indexed but missing`);
  const svg = n.endsWith(".svg");
  return { name: n, id: f?.id ?? n, variant: f?.variant ?? "", type: f?.type ?? "", ...(svg ? { svg: readFileSync(path, "utf8") } : { png: readFileSync(path).toString("base64") }) };
});
const data = {
  sources: { master: src.master, vi: src.vi },
  fit: { scale: src.fit.scale, rms: src.fit.rms },
  logo: { version: logo.version, adopted: logo.adopted, ring: logo.ring, point: logo.point, combinations: logo.combinations, usage: logo.usage ?? {}, retired: logo.retired ?? [] },
  axis: logo.axis, clear: logo.clear, bounds: drawn.box,
  wasm: wasm.toString("base64"),
  canvas: { calligraphy, latin, lockupDots },
  files,
  source: { repo, commit: git("rev-parse", "HEAD"), date: git("log", "-1", "--format=%cs") },
};
const app = await build({ entryPoints: [join(ROOT, "src/dots/main.ts")], bundle: true, write: false, format: "iife", target: "es2020", minify: true, legalComments: "none" });
const appJS = (app.outputFiles[0]?.text ?? "").replace(/<\/script/gi, "<\\/script");
const json = JSON.stringify(data).replace(/</g, "\\u003c");

const FONTS = "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@500;600;700&display=swap";
const head = `<title>西顶点阵</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="西顶点阵：逐个调整标识的 32 个点位，镜像对称、行列对齐，并与设计原稿逐点比对。">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<style>
${toCSS(tokens, true)}
${readFileSync(join(DS, "components/bundle.css"), "utf8")}
${readFileSync(join(ROOT, "src/dots/dots.css"), "utf8")}
</style>`;

const body = `<div class="dt-wrap">
<header class="dt-head">
  <div><span class="dt-latin">Xiding Dot Editor</span><h1>西顶点阵</h1>
  <p class="dt-lede">标识的 32 个点位（单点或双点）逐个可选、可拖、可改大小、可删、可恢复。一键镜像对称、行对齐、列对齐，并与设计原稿逐点比对，单位是源单位 u（标识墨高 1356 u）。</p></div>
  <div class="dt-save" id="save-bar" aria-live="polite"></div>
  <div class="dt-theme" id="theme" role="group" aria-label="主题"><button type="button" data-theme="" aria-pressed="true">系统</button><button type="button" data-theme="light" aria-pressed="false">浅</button><button type="button" data-theme="dark" aria-pressed="false">深</button></div>
</header>
<nav class="dt-tabs" role="tablist" aria-label="视图">
  <button type="button" role="tab" data-tab="dots" aria-selected="true">点阵 <small>Dots</small></button>
  <button type="button" role="tab" data-tab="canvas" aria-selected="false">组合画布 <small>Canvas</small></button>
  <button type="button" role="tab" data-tab="assets" aria-selected="false">资产合集 <small>Collection</small></button>
  <button type="button" role="tab" data-tab="proposals" aria-selected="false">提案 <small>Proposals</small></button>
</nav>
<div id="view-dots">
<main class="dt">
  <form class="xd-panel dt-controls" id="controls" aria-label="设置"></form>
  <section class="dt-view" aria-label="标识">
    <div class="dt-viewmode" id="viewmode" role="group" aria-label="视图"></div>
    <div class="dt-stage"><svg id="stage-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="西顶标识，可编辑"></svg></div>
    <div class="dt-actions">
      <button type="button" class="xd-btn xd-btn--primary" id="b-copy">复制 SVG</button>
      <button type="button" class="xd-btn" id="b-save">保存 SVG</button>
      <button type="button" class="xd-btn" id="b-json">复制点位 JSON</button>
      <span class="dt-status" id="status" role="status" aria-live="polite"></span>
    </div>
    <textarea class="dt-fallback" id="fallback" hidden readonly aria-label="复制用的文本"></textarea>
  </section>
  <aside class="dt-side">
    <div class="dt-card"><h2>点位 <small>Mark</small></h2><div id="inspector"></div></div>
    <div class="dt-card"><h2>测量 <small id="engine"></small></h2><table class="dt-metrics"><tbody id="metrics"></tbody></table></div>
  </aside>
</main>
<section class="dt-tables" aria-label="点位表">
  <h2>32 个点位</h2>
  <p>中心、半径与双点半距，单位 u；Δ 是对所选参照的偏差。点编号选中，删除与恢复在行尾。</p>
  <div class="xd-table-scroll"><table class="xd-table"><thead><tr><th>点位</th><th>x</th><th>y</th><th>r</th><th>半距</th><th>样式</th><th>Δx</th><th>Δy</th><th></th></tr></thead><tbody id="marks"></tbody></table></div>
</section>
</div>
<div id="view-canvas" hidden>
<main class="dt">
  <form class="xd-panel dt-controls" id="cv-side" aria-label="画布设置">
    <fieldset><legend>组合 <small>Combinations</small></legend>
      <ul class="cv-combos" id="cv-combos"></ul>
      <div class="dt-tools"><button type="button" class="xd-btn" id="cv-new">新建</button><button type="button" class="xd-btn" id="cv-copy">复制</button><button type="button" class="xd-btn" id="cv-remove">删除组合</button><button type="button" class="xd-btn" id="cv-undo">撤销</button></div>
      <label class="xd-field">名称<input type="text" id="cv-name"></label>
      <label class="xd-field">画板<select id="cv-board"></select></label>
      <label class="xd-field">底色<select id="cv-ground"></select></label></fieldset>
    <fieldset><legend>添加 <small>Add</small></legend>
      <div class="dt-tools"><button type="button" class="xd-btn" data-add="mark">标识</button><button type="button" class="xd-btn" data-add="xiding">西頂 书法</button><button type="button" class="xd-btn" data-add="full">西頂廣仁宮 书法</button><button type="button" class="xd-btn" data-add="latin">英文名</button><button type="button" class="xd-btn" data-add="text">文字</button></div>
      <p class="xd-hint">标识按「点阵」里当前的点位画；书法与英文名是设计原稿组合里的轮廓。</p></fieldset>
    <fieldset><legend>参考线 <small>Guides</small></legend><div class="xd-stack" id="cv-guides"></div>
      <div class="dt-guide-add"><label class="xd-field">竖线 x<input type="number" id="cv-gx" step="0.5" value="600"></label><button type="button" class="xd-btn" id="cv-addx">添加</button></div>
      <div class="dt-guide-add"><label class="xd-field">横线 y<input type="number" id="cv-gy" step="0.5" value="600"></label><button type="button" class="xd-btn" id="cv-addy">添加</button></div>
      <ul class="dt-guide-list" id="cv-guide-list"></ul>
      <button type="button" class="xd-btn dt-wide" id="cv-clear-guides">清除自定参考线</button></fieldset>
  </form>
  <section class="dt-view" aria-label="画板">
    <div class="dt-stage cv-stage"><svg id="cv-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="组合画板"></svg></div>
    <div class="dt-actions">
      <button type="button" class="xd-btn xd-btn--primary" id="cv-copy-svg">复制 SVG</button>
      <button type="button" class="xd-btn" id="cv-copy-json">复制组合 JSON</button>
      <span class="xd-hint">组合是推敲稿：由品牌负责人在下方「品牌手册 · 常规用法」决定采用后，才收入设计系统（标识规范 L5.4）。</span>
    </div>
    <textarea class="dt-fallback" id="cv-fallback" hidden readonly aria-label="复制用的文本"></textarea>
  </section>
  <aside class="dt-side">
    <div class="dt-card"><h2>元素 <small>Element</small></h2><div id="cv-inspector"></div></div>
  </aside>
</main>
<section class="cv-book" id="cv-book" aria-label="品牌手册 · 常规用法"></section>
</div>
<div id="view-assets" hidden></div>
<div id="view-proposals" hidden></div>
<footer class="dt-foot" id="source"></footer>
</div>
<script type="application/json" id="xd-dots-data">${json}</script>
<script>${appJS}</script>`;

const page = `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head}
</head>
<body>
${body}
</body>
</html>
`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(`dots: ${out} (${(page.length / 1024).toFixed(0)} KB, wasm ${(wasm.length / 1024).toFixed(1)} KB, VI fit rms ${src.fit.rms.toFixed(3)} u)`);
if (artifact) {
  mkdirSync(dirname(artifact), { recursive: true });
  writeFileSync(artifact, `${head}\n${body}\n`);
  console.log(`dots artifact: ${artifact}`);
}
