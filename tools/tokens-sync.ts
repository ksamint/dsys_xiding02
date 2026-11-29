/* One source for token material: design-system/tokens.json. Every other file takes its colours, and its CSS custom
   properties, from what this tool writes, and no file types a colour of its own.

     node --experimental-strip-types tools/tokens-sync.ts           write every generated module and block
     node --experimental-strip-types tools/tokens-sync.ts --check   exit 1 if a block is stale, or a source file types
                                                                    a colour outside one (npm run tokens:check)

   What is written:
     - src/shared/tokens.ts and cards/xiding-qr/web/src/tokens.ts: whole modules, `export const TOKENS`;
     - design-system/components/src/xiding.ts and cards/xiding-card/src/card.ts: a `const TOKENS` between
       // @tokens:begin and // @tokens:end (the card editor's files share one scope, card.ts first);
     - src/shared/base.css (which every page loads), cards/xiding-qr/web/app.css and the <style> of
       cards/xiding-card/page.html: the custom properties of every token, both themes, between
       /* @tokens:begin *\/ and /* @tokens:end *\/.
   The Node tools read tokens.json themselves (palette()). TOKENS keys are token names; a colour's dark value is
   "<name>@dark". */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Family, type Tokens, loadTokens, toCSS } from "./tokens.ts";

const ROOT = join(import.meta.dirname, "..");
export const TOKENS_FILE = join(ROOT, "design-system/tokens.json");

/** Every colour token, light value under its name and dark value under name@dark, then the tool family. */
export function palette(t: Tokens = loadTokens(TOKENS_FILE)): Record<string, string> {
  const out: Record<string, string> = {};
  const [first, ...rest] = t.color.themes.map((x) => x.id);
  for (const tok of t.color.tokens) {
    if (typeof tok.value === "string") { out[tok.name] = tok.value; continue; }
    const light = tok.value[first ?? "light"];
    if (light !== undefined) out[tok.name] = light;
    for (const th of rest) { const v = tok.value[th]; if (v !== undefined && v !== light) out[`${tok.name}@${th}`] = v; }
  }
  for (const tok of (t["tool"] as Family | undefined)?.tokens ?? []) if (typeof tok.value === "string") out[tok.name] = tok.value;
  // aliases ({name}) resolve to the value they name
  for (const [k, v] of Object.entries(out)) { const a = /^\{(.+)\}$/.exec(v)?.[1]; if (a && out[a]) out[k] = out[a] as string; }
  return out;
}

/** The name a colour value is written as: brand-* first, then the order of tokens.json. */
export function nameOf(hex: string, p: Record<string, string> = palette()): string | null {
  const v = hex.toUpperCase(), all = Object.entries(p).filter(([, x]) => x.toUpperCase() === v).map(([k]) => k);
  return all.find((k) => k.startsWith("brand-")) ?? all.find((k) => !k.includes("@")) ?? all[0] ?? null;
}

/** The names as a type, the values as plain strings, so a variable given one colour can later take another. */
const tsTokens = (p: Record<string, string>, exported: boolean): string => {
  const x = exported ? "export " : "";
  return `${x}type TokenName =\n${Object.keys(p).map((k) => `  | ${JSON.stringify(k)}`).join("\n")};\n${x}const TOKENS: Readonly<Record<TokenName, string>> = {\n${Object.entries(p).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}\n};`;
};
const HEAD = "Generated from design-system/tokens.json by tools/tokens-sync.ts: do not edit; run npm run tokens:apply.";

/** The custom properties of every token: colour and shadow per theme, the other families and the font families. */
/** With each colour's value in every theme as a constant (--paper-light, --paper-dark), for what keeps one theme
    whatever the page shows (a printed sheet). */
export function cssBlock(t: Tokens = loadTokens(TOKENS_FILE)): string {
  const ids = t.color.themes.map((x) => x.id), fixed: string[] = [];
  for (const tok of t.color.tokens) {
    if (typeof tok.value === "string") continue;
    for (const th of ids) { const v = tok.value[th]; if (v !== undefined && !/^\{/.test(v)) fixed.push(`  --${tok.name}-${th}: ${v};`); }
  }
  const css = toCSS(t, true).split("\n").filter((l) => !/^\.[A-Za-z0-9_-]+ \{/.test(l)).join("\n").trimEnd();
  return `${css}\n:root {\n${fixed.join("\n")}\n}`;
}

const TS_BLOCK = /^([ \t]*)\/\/ @tokens:begin\n[\s\S]*?^[ \t]*\/\/ @tokens:end$/m;
const CSS_BLOCK = /\/\* @tokens:begin \*\/[\s\S]*?\/\* @tokens:end \*\//;
function withBlock(text: string, re: RegExp, body: string, where: string): string {
  if (!re.test(text)) throw new Error(`${where}: no @tokens block`);
  return text.replace(re, () => body);
}

export const MODULES = ["src/shared/tokens.ts", "cards/xiding-qr/web/src/tokens.ts"];
export const TS_BLOCKS = ["design-system/components/src/xiding.ts", "cards/xiding-card/src/card.ts"];
export const CSS_BLOCKS = ["src/shared/base.css", "cards/xiding-qr/web/app.css", "cards/xiding-card/page.html"];

/** path → the contents tokens.json gives it. */
export function outputs(t: Tokens = loadTokens(TOKENS_FILE)): Record<string, string> {
  const p = palette(t), out: Record<string, string> = {};
  for (const m of MODULES) out[m] = `// ${HEAD}\n${tsTokens(p, true)}\n`;
  for (const f of TS_BLOCKS) out[f] = withBlock(readFileSync(join(ROOT, f), "utf8"), TS_BLOCK, `// @tokens:begin\n// ${HEAD}\n${tsTokens(p, false)}\n// @tokens:end`, f);
  const css = cssBlock(t);
  for (const f of CSS_BLOCKS) out[f] = withBlock(readFileSync(join(ROOT, f), "utf8"), CSS_BLOCK, `/* @tokens:begin */\n/* ${HEAD} */\n${css}\n/* @tokens:end */`, f);
  return out;
}

// ---------------- the gate: no colour typed outside the generated material ----------------

/** The source files that make pages, cards, files and tools. Tests and checks may name a colour to look for it. */
function sources(): string[] {
  const all = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" }).split("\n");
  return all.filter((f) => /\.(ts|css|html)$/.test(f)
    && /^(src|cards|tools)\/|^design-system\/components\/(src\/|[A-Za-z]+\/preview\.html$)/.test(f)
    && !/^(out|dist)\//.test(f) && !f.includes("/node_modules/") && !f.includes("/dist/")
    && !MODULES.includes(f) && f !== "tools/tokens.ts" && f !== "tools/tokens-sync.ts");
}
const HEX6 = /#[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?(?![0-9A-Za-z_-])/g;
// a three-digit colour only where a colour can stand: after a colon, a quote, a parenthesis, a comma or a space
const HEX3 = /(?<=[\s:"'(,=])#[0-9A-Fa-f]{3}(?![0-9A-Za-z_-])/g;
// a colour written as rgb()/rgba() other than black or white at an alpha (shadows)
const RGB = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,[^)]*)?\)/g;

export interface Typed { file: string; line: number; text: string; token: string | null }
/** Every colour a source file types outside its generated block. */
export function typed(): Typed[] {
  const p = palette(), out: Typed[] = [];
  for (const f of sources()) {
    let text: string;
    try { text = readFileSync(join(ROOT, f), "utf8"); } catch { continue; }
    text = text.replace(TS_BLOCK, (m) => m.replace(/[^\n]/g, " ")).replace(CSS_BLOCK, (m) => m.replace(/[^\n]/g, " "));
    text.split("\n").forEach((l, i) => {
      for (const m of l.matchAll(RGB)) {
        const [r, g, b] = [m[1], m[2], m[3]].map(Number) as [number, number, number];
        if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) continue;
        out.push({ file: f, line: i + 1, text: m[0], token: nameOf(`#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`, p) });
      }
      for (const m of [...l.matchAll(HEX6), ...l.matchAll(HEX3)]) out.push({ file: f, line: i + 1, text: m[0], token: nameOf(m[0].length === 4 ? `#${[...m[0].slice(1)].map((c) => c + c).join("")}` : m[0].slice(0, 7), p) });
    });
  }
  return out;
}

/** Fill {{token:name}} placeholders (a colour named in text a page shows, a meta tag) from tokens.json. */
export function fillTokens(text: string, p: Record<string, string> = palette()): string {
  return text.replace(/\{\{token:([A-Za-z0-9@_.-]+)\}\}/g, (_, n: string) => { const v = p[n]; if (!v) throw new Error(`no token ${n}`); return v; });
}

export function stale(): string[] {
  return Object.entries(outputs()).filter(([p, body]) => { try { return readFileSync(join(ROOT, p), "utf8") !== body; } catch { return true; } }).map(([p]) => p);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--check")) {
    const s = stale(), t = typed();
    if (s.length) console.error(`out of step with design-system/tokens.json (run npm run tokens:apply):\n  ${s.join("\n  ")}`);
    if (t.length) console.error(`colours typed outside design-system/tokens.json (use TOKENS, var(--name) or Xiding.token()):\n  ${t.map((x) => `${x.file}:${x.line} ${x.text}${x.token ? ` (= ${x.token})` : " (no such token)"}`).join("\n  ")}`);
    if (s.length || t.length) process.exit(1);
    console.log(`tokens: every copy matches design-system/tokens.json; no colour typed outside it`);
  } else {
    const files = outputs();
    for (const [p, body] of Object.entries(files)) writeFileSync(join(ROOT, p), body);
    console.log(`tokens: ${Object.keys(files).length} files written from design-system/tokens.json`);
  }
}
