// 保存为最新 · the editor's shared store. The latest adjusted mark and the latest combinations are kept on the published
// editor itself (the artifact's `db`), the same on every device: `latest/master` and `latest/canvas`, and the owner's
// decisions on the usage standards, `latest/usage`, written as each one is made. Only the owner
// and editors write them (rules declared at publish); everyone who opens the editor reads them. Applying the latest to
// the repository is a separate, checked step: `npm run logo:apply -- --from <file>` (see design-system/logo.md L1).
import type { Mark } from "./geometry";

export interface LatestMaster { marks: Mark[]; ring: number; point: number; savedAt: string; savedBy: string }
export interface LatestCanvas { combos: unknown[]; savedAt: string; savedBy: string }
export type Decision = "adopt" | "reject" | "pending";
export interface LatestUsage { decisions: Record<string, Decision>; savedAt: string; savedBy: string }
interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface DocRef { set(d: Record<string, unknown>): Promise<void>; onSnapshot(next: (s: Snap) => void, err?: (e: { code: string }) => void): () => void }
interface Db { doc(path: string): DocRef }
interface User { id(): Promise<string | null>; canEdit(): Promise<boolean>; profiles(ids: string[]): Promise<Record<string, { name: string; isMe?: boolean } | null>> }

const use = async (name: string): Promise<unknown> => {
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  return c?.use ? c.use(name) : null;
};

export interface Store {
  canSave: boolean;
  me: string | null;
  saveMaster(m: Omit<LatestMaster, "savedAt" | "savedBy">): Promise<string>;
  saveCanvas(combos: unknown[]): Promise<string>;
  onMaster(fn: (m: LatestMaster | null) => void): void;
  onCanvas(fn: (c: LatestCanvas | null) => void): void;
  saveUsage(decisions: Record<string, Decision>): Promise<string>;
  onUsage(fn: (u: LatestUsage | null) => void): void;
  /** The name to show for a saver's id, as this viewer may see it. */
  nameOf(id: string): Promise<string>;
}

const isMark = (v: unknown): v is Mark => {
  const m = v as Partial<Mark> | null;
  return !!m && typeof m.x === "number" && typeof m.y === "number" && typeof m.r === "number" && typeof m.half === "number" && typeof m.alive === "boolean";
};

/** The store, or null where this view cannot use one (signed out, not served, or no answer in 10 s). */
export async function connect(): Promise<Store | null> {
  const timeout = new Promise<null>((res) => window.setTimeout(() => res(null), 10000));
  const db = (await Promise.race([use("db"), timeout])) as Db | null;
  if (!db) return null;
  const user = (await use("user")) as User | null;
  const me = (await user?.id()) ?? null;
  const canSave = (await user?.canEdit()) ?? false;
  const stamp = (): { savedAt: string; savedBy: string } => ({ savedAt: new Date().toISOString(), savedBy: me ?? "" });
  return {
    canSave, me,
    async saveMaster(m) {
      const body = { marks: m.marks.map((x) => ({ x: x.x, y: x.y, r: x.r, half: x.half, alive: x.alive })), ring: m.ring, point: m.point, ...stamp() };
      await db.doc("latest/master").set(body);
      return body.savedAt;
    },
    async saveCanvas(combos) {
      const body = { combos: JSON.parse(JSON.stringify(combos)) as unknown[], ...stamp() };
      await db.doc("latest/canvas").set(body);
      return body.savedAt;
    },
    onMaster(fn) {
      db.doc("latest/master").onSnapshot((s) => {
        const d = s.exists ? s.data() : undefined, marks = d?.["marks"];
        if (!d || !Array.isArray(marks) || marks.length !== 32 || !marks.every(isMark)) { fn(null); return; }
        fn({ marks: marks.map((x) => ({ ...x })), ring: Number(d["ring"]) || 6, point: Number(d["point"]) || 4, savedAt: String(d["savedAt"] ?? ""), savedBy: String(d["savedBy"] ?? "") });
      }, () => fn(null));
    },
    onCanvas(fn) {
      db.doc("latest/canvas").onSnapshot((s) => {
        const d = s.exists ? s.data() : undefined, combos = d?.["combos"];
        fn(d && Array.isArray(combos) ? { combos, savedAt: String(d["savedAt"] ?? ""), savedBy: String(d["savedBy"] ?? "") } : null);
      }, () => fn(null));
    },
    async saveUsage(decisions) {
      const body = { decisions: { ...decisions }, ...stamp() };
      await db.doc("latest/usage").set(body);
      return body.savedAt;
    },
    onUsage(fn) {
      db.doc("latest/usage").onSnapshot((s) => {
        const d = s.exists ? s.data() : undefined, raw = d?.["decisions"];
        if (!d || !raw || typeof raw !== "object") { fn(null); return; }
        const decisions: Record<string, Decision> = {};
        for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (v === "adopt" || v === "reject" || v === "pending") decisions[k] = v;
        fn({ decisions, savedAt: String(d["savedAt"] ?? ""), savedBy: String(d["savedBy"] ?? "") });
      }, () => fn(null));
    },
    async nameOf(id) {
      if (!id) return "某人";
      if (id === me) return "你";
      const p = (await user?.profiles([id]))?.[id];
      return p?.name || "编辑者";
    },
  };
}
