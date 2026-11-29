// The logo standard (design-system/logo.md) is checked against the system it describes: it names every logo asset,
// cites only ids, tokens and pairs that exist, and states the same clear space and smallest size as the tokens and
// the Mark component.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import vm from "node:vm";

const DS = new URL("../design-system/", import.meta.url).pathname;
const doc = readFileSync(`${DS}logo.md`, "utf8");
const index = JSON.parse(readFileSync(`${DS}design-system.json`, "utf8")) as {
  assetGroups: Record<string, { order: string[]; files: Record<string, { id: string }> }>;
};
const idsOf = (group: string): string[] => {
  const g = index.assetGroups[group];
  assert.ok(g, `asset group ${group}`);
  return g.order.map((n) => g.files[n]!.id);
};
const tokens = JSON.parse(readFileSync(`${DS}tokens.json`, "utf8")) as Record<string, { tokens?: { name: string; value: string }[] }>;
const token = new Map<string, string>(Object.values(tokens).flatMap((f) => (Array.isArray(f?.tokens) ? f.tokens.map((t) => [t.name, t.value] as [string, string]) : [])));
const styles = (tokens["type"] as unknown as { groups: { styles: { name: string }[] }[] }).groups.flatMap((g) => g.styles.map((s) => s.name));
for (const n of styles) token.set(n, "type");
const cited = (re: RegExp): string[] => [...new Set([...doc.matchAll(re)].map((m) => m[1]!))];

test("logo standard: every Logos, VI and Temple asset is named, and every cited id exists", () => {
  const all = new Set(Object.keys(index.assetGroups).flatMap(idsOf));
  const missing = [...idsOf("Logos"), ...idsOf("VI"), ...idsOf("Temple")].filter((id) => !doc.includes(`\`${id}\``));
  assert.deepEqual(missing, [], "assets the standard does not say how to use");
  const unknown = cited(/`((?:logos|vi|temple)\.[A-Za-z0-9.-]+)`/g).filter((id) => !all.has(id));
  assert.deepEqual(unknown, [], "ids the standard cites that design-system.json does not have");
});

test("logo standard: the approved pairs are Xiding.PRESETS, each with its own file", () => {
  const sandbox: Record<string, unknown> = {};
  vm.runInNewContext(readFileSync(`${DS}components/bundle.js`, "utf8"), sandbox);
  const presets = JSON.parse(JSON.stringify((sandbox["Xiding"] as { PRESETS: [string, string][] }).PRESETS)) as [string, string][];
  const rows = [...doc.matchAll(/^\| `(\w+)` \| `(\w+)` \| `([^`]+)` \|$/gm)].map((m) => [m[1]!, m[2]!, m[3]!] as const);
  assert.deepEqual(rows.map(([c, s]) => [c, s]), presets);
  for (const [c, s, id] of rows) assert.equal(id, `logos.mark.${c}-${s}`);
});

test("logo standard: the tokens it cites exist, and its clear space and smallest size agree with the system", () => {
  const names = cited(/`((?:mark|brand|vi)-[a-z-]+)`/g);
  assert.deepEqual(names.filter((n) => !token.has(n)), [], "tokens the standard cites that tokens.json does not have");
  const clear = /(\d+) of its (\d+) units of `mark-height`/.exec(doc);
  assert.ok(clear, "L4.1 states the clear space in units");
  assert.equal(clear[1], token.get("mark-clear"));
  assert.equal(clear[2], token.get("mark-height"));
  const pad = /const PAD = (\d+);/.exec(readFileSync(`${DS}components/src/xiding.ts`, "utf8"));
  assert.equal(pad?.[1], token.get("mark-clear"), "Xiding.PAD");
  const sizes = (s: string) => /([\d.]+) ?mm tall in print[^,]*, ([\d.]+) ?px/.exec(s)?.slice(1);
  const mark = readFileSync(`${DS}components/Mark/README.md`, "utf8");
  assert.ok(sizes(doc), "L4.3 states the smallest size");
  assert.deepEqual(sizes(doc), sizes(mark), "logo.md and components/Mark/README.md");
  assert.deepEqual(sizes(doc), sizes(readFileSync(`${DS}README.md`, "utf8")), "logo.md and README.md");
});

test("no lockup: the mark stands alone in the bundle, the assets and the pages (removed by the owner on 2026-11-28)", () => {
  const sandbox: Record<string, unknown> = {};
  vm.runInNewContext(readFileSync(`${DS}components/bundle.js`, "utf8"), sandbox);
  const X = sandbox["Xiding"] as Record<string, unknown> & { mark(o: Record<string, unknown>): string; kit(): { group: string; name: string }[]; art: Record<string, unknown> };
  assert.equal(X["subBrand"], undefined, "Xiding.subBrand");
  assert.equal(X.art["wordmark"], undefined, "Xiding.art.wordmark");
  assert.ok(!/<text/.test(X.mark({ lockup: "horizontal" })), "Xiding.mark() draws no type");
  const groups = [...new Set(JSON.parse(JSON.stringify(X.kit())).map((a: { group: string }) => a.group))];
  for (const g of ["Lockups", "Sub-brands", "Wordmarks"]) assert.ok(!groups.includes(g), `kit group ${g}`);
  assert.ok(!JSON.parse(JSON.stringify(X.kit())).some((a: { name: string }) => a.name === "xiding-card-front"), "the card front is not a kit asset");
  for (const g of ["Wordmarks", "Cards"]) assert.equal(index.assetGroups[g], undefined, `asset group ${g}`);
  for (const c of ["Lockup", "LockupMotion", "SubBrand"]) assert.ok(!existsSync(`${DS}components/${c}`), `component ${c}`);
  const pages = ["src/shared/mark.ts", "src/deck/render.ts", "src/site/render.ts", "src/onepager/render.ts", "src/shared/base.css"].map((f) => readFileSync(f, "utf8")).join("\n");
  assert.ok(!/lockupSvg|xd-lockup/.test(pages), "the pages draw no lockup");
  assert.match(readFileSync("src/site/render.ts", "utf8"), /class="top__brand"[^`]*\$\{markSvg\(\{ tight: true \}\)\}<\/a>/, "the site header is the mark alone");
  assert.match(readFileSync("tools/showcase.ts", "utf8"), /class="sc-bar__brand"[^>]*>\$\{markSVG\}<\/a>/, "the showcase bar is the mark alone");
});

test("logo standard: rules are numbered L1 to L8 in order", () => {
  const heads = [...doc.matchAll(/^## (L\d+) · /gm)].map((m) => m[1]);
  assert.deepEqual(heads, ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"]);
});

test("one source: design-system/logo.json, and every copy of the mark written from it", async () => {
  const tool = (await import(new URL("../tools/logo.ts", import.meta.url).href)) as {
    readLogo(): { marks: { id: string; x: number; y: number; r: number; half: number; alive: boolean }[] };
    stale(): string[];
    derive(doc: unknown): { circles: [number, number, number][] };
    bundleCircles(): { cx: number; cy: number; r: number }[];
  };
  const doc = tool.readLogo();
  assert.equal(doc.marks.length, 32);
  assert.deepEqual(tool.stale(), [], "run npm run logo:apply");
  const key = (cs: [number, number, number][]): string[] => cs.map(([x, y, r]) => `${Math.round(x * 1000) / 1000},${Math.round(y * 1000) / 1000},${Math.round(r * 1000) / 1000}`).sort();
  const want = key(tool.derive(doc).circles);
  assert.deepEqual(key(tool.bundleCircles().map((c) => [c.cx, c.cy, c.r])), want, "the bundle draws logo.json");
  const { circles } = (await import(new URL("../src/shared/mark.ts", import.meta.url).href)) as { circles(): { cx: number; cy: number; r: number }[] };
  assert.deepEqual(key(circles().map((c) => [c.cx, c.cy, c.r])), want, "the pages draw logo.json");
  // nothing else holds its own copy of the mark's points
  for (const gone of ["xiding-mark-points-extracted.json", "xiding-mark-points-trued.json", "xiding-mark-points-master.json"]) assert.ok(!existsSync(`${DS}assets/Logos/${gone}`), gone);
  assert.ok(!existsSync("src/simulator"), "the simulator is gone: the dot editor is the one tool");
  for (const f of ["cards/xiding-card/src/card.ts", "src/shared/mark.ts", "design-system/components/src/xiding.ts"]) assert.match(readFileSync(f, "utf8"), /\/\/ @logo:begin/, f);
  for (const f of readdirSync(`${DS}assets/Temple`).filter((n) => n.endsWith(".svg"))) {
    assert.ok(!/ L 241\.398438 280\.359375 L 241\.398438 161\.476562/.test(readFileSync(`${DS}assets/Temple/${f}`, "utf8")), `${f}: no square (L6.7)`);
  }
});

test("applying a save: the owner's decisions go into logo.json, with the combinations of the adopted standards only", async () => {
  const tool = (await import(new URL("../tools/logo.ts", import.meta.url).href)) as {
    readLogo(): { version: number; marks: { x: number; y: number; r: number; half: number; alive: boolean }[] };
    take(file: string): { version: number; usage?: Record<string, string>; combinations: { std?: string }[]; marks: { id: string }[] };
  };
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const now = tool.readLogo(), dir = mkdtempSync(`${tmpdir()}/logo-`), file = `${dir}/latest.json`;
  const combo = (std?: string): Record<string, unknown> => ({ id: std ?? "study", name: std ?? "study", w: 100, h: 100, ground: "white", elems: [], ...(std ? { std } : {}) });
  writeFileSync(file, JSON.stringify({
    // the store keeps the marks in order, without ids
    master: { marks: now.marks.map(({ x, y, r, half, alive }) => ({ x, y, r, half, alive })), ring: 6, point: 4 },
    canvas: { combos: [combo("mark"), combo("temple-horizontal"), combo()] },
    usage: { decisions: { mark: "adopt", "temple-horizontal": "reject", "temple-stacked": "pending" } },
  }));
  try {
    const doc = tool.take(file);
    assert.equal(doc.version, now.version + 1);
    assert.deepEqual(doc.usage, { mark: "adopt", "temple-horizontal": "reject", "temple-stacked": "pending" });
    assert.deepEqual(doc.combinations.map((c) => c.std), ["mark"], "only the adopted standard's combination is kept");
    assert.equal(doc.marks[0]?.id, "A1", "the ids come from logo.json by position");
    writeFileSync(file, JSON.stringify({ usage: { decisions: { mark: "maybe" } } }));
    assert.throws(() => tool.take(file), /usage must map/);
  } finally { rmSync(dir, { recursive: true }); }
});

test("the old version is kept in logo.json only as a reference, tagged do not use, and nothing draws it", async () => {
  const tool = (await import(new URL("../tools/logo.ts", import.meta.url).href)) as {
    readLogo(): { marks: { x: number; y: number; half: number; alive: boolean }[]; retired?: { version: number; note: string; marks: { x: number; y: number; half: number; alive: boolean }[] }[] };
    RETIRED_NOTE: string; bundleCircles(): { cx: number; cy: number }[];
  };
  const doc = tool.readLogo();
  for (const r of doc.retired ?? []) {
    assert.equal(r.note, tool.RETIRED_NOTE, `version ${r.version} is tagged old, do not use`);
    // a circle only the old version has must not appear in the bundle, the pages, the cards or the files
    const now = new Set(doc.marks.filter((m) => m.alive).flatMap((m) => (m.half > 0 ? [m.x - m.half, m.x + m.half] : [m.x]).map((x) => `${x.toFixed(2)},${m.y.toFixed(2)}`)));
    const only = r.marks.filter((m) => m.alive).flatMap((m) => (m.half > 0 ? [m.x - m.half, m.x + m.half] : [m.x]).map((x) => `${x.toFixed(2)},${m.y.toFixed(2)}`)).filter((k) => !now.has(k));
    const drawn = new Set(tool.bundleCircles().map((c) => `${c.cx.toFixed(2)},${c.cy.toFixed(2)}`));
    assert.deepEqual(only.filter((k) => drawn.has(k)), [], "the bundle draws none of the old version's own circles");
    const files = ["src/shared/mark.ts", "cards/xiding-card/src/card.ts", "cards/xiding-qr/web/src/mark-data.ts", "design-system/assets/Logos/xiding-mark-teal-dot.svg", "design-system/assets/Temple/xiding-temple-lockup-teal.svg"].map((p) => readFileSync(p, "utf8")).join("\n");
    const stray = only.filter((k) => { const [x, y] = k.split(","); return new RegExp(`\\b${(x ?? "").replace(".", "\\.")}\\b[^\\n]{0,40}\\b${(y ?? "").replace(".", "\\.")}\\b`).test(files); });
    assert.deepEqual(stray, [], "no copy holds the old version's circles");
  }
});
