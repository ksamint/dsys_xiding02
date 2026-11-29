/* 品牌手册 · 常规用法: the regular uses of the logo proposed for the owner's decision on 组合画布. Each proposal is built
   in the mark's own units (ink height 1356, clear space 140) from two sources only: the mark as it stands in the editor,
   and the VI's own lockup (design-system/assets/Temple/xiding-temple-lockup-teal.svg: the master's dots over the VI's
   西頂廣仁宮 and Latin name). Its ratios are measured from that lockup, not typed in. A proposal is a study until the
   owner adopts it and the adoption is applied to design-system/logo.json (logo.md L1.6, L5.4). */
import { type Combo, elem } from "./combo";

export type Decision = "adopt" | "reject" | "pending";
export const DECISIONS: [Decision, string][] = [["adopt", "采用"], ["reject", "不采用"], ["pending", "待定"]];
export type Box = [number, number, number, number];
/** Ink boxes in the lockup's units, and the mark's ink box and clear space in its own units. */
export interface Measure { dots: Box; name: Box; latin: Box; markW: number; markH: number; clear: number }
export interface Standard {
  id: string; name: string; en: string;
  /** "adopt": recommended as a standard; "try": recommended for a trial before deciding. */
  recommend: "adopt" | "try";
  why: string; scope: string; spec: string[];
  build(): Combo;
}

const f = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d);
/** The mark's own smallest size (logo.md L4.3); a standard is as small as its mark allows. */
const MIN_MM = 9.5, MIN_PX = 24;

export function standards(m: Measure): Standard[] {
  const H = m.dots[3] - m.dots[1], k = m.markH / H, c = m.clear, MW = m.markW, MH = m.markH;
  const r = {
    nameH: (m.name[3] - m.name[1]) / H,
    gap: (m.name[1] - m.dots[3]) / H,
    nameW: (m.name[2] - m.name[0]) / H,
  };
  const size = (tall: number): string => `最小：点阵 ${MIN_MM} mm / ${MIN_PX} px 高时，整体高 ${f(MIN_MM * tall, 1)} mm / ${Math.ceil(MIN_PX * tall)} px（L4.3）`;
  const clearLine = `四周留白 ${c} / ${MH}，即点阵高的 ${f(c / MH, 3)}（L4.1），量在整个组合的外框上`;

  /** The VI's stacked lockup in mark units, with or without the Latin line, on a board that is its clear space. */
  const stacked = (latin: boolean, id: string, name: string): Combo => {
    const parts = latin ? [m.dots, m.name, m.latin] : [m.dots, m.name];
    const left = Math.min(...parts.map((b) => b[0])), right = Math.max(...parts.map((b) => b[2]));
    const bottom = (latin ? m.latin : m.name)[3];
    const at = (b: Box): [number, number, number] => [c + (b[0] - left) * k, c + (b[1] - m.dots[1]) * k, (b[3] - b[1]) * k];
    const [mx, my, mh] = at(m.dots), [nx, ny, nh] = at(m.name), [lx, ly, lh] = at(m.latin);
    const mark = elem("mark", mx, my, mh, "vi");
    mark.style = "dot";
    const elems = [mark, elem("full", nx, ny, nh, "vi")];
    if (latin) elems.push(elem("latin", lx, ly, lh, "vi"));
    return { id, name, std: id, w: Math.round((right - left) * k + 2 * c), h: Math.round((bottom - m.dots[1]) * k + 2 * c), ground: "white", elems };
  };
  const tallStacked = (latin: boolean): number => ((latin ? m.latin : m.name)[3] - m.dots[1]) / H;

  return [
    {
      id: "mark", name: "主标识 · 仅点阵", en: "Primary logo · dots only", recommend: "adopt",
      why: "现行标准：一个标识代表西顶文化与三个品牌，任何场合都能用，最小也清楚。",
      scope: "西顶文化（西顶艺术、西顶新知、西顶时光）所有场合：页头、名片、海报、头像、标牌。",
      spec: [
        "点阵单独使用，点状（dot），不配任何文字（L1、L5）",
        "配色四种：白点庙青底（首选）、黑点白底、白点黑底、青点白底（L3）",
        clearLine,
        `最小：${MIN_MM} mm / ${MIN_PX} px 高（L4.3）`,
        "一个底色，不加方块、底板或框（L6.7）",
      ],
      build: () => {
        const mark = elem("mark", c, c, MH, "white");
        mark.style = "dot";
        return { id: "mark", name: "主标识 · 仅点阵", std: "mark", w: MW + 2 * c, h: MH + 2 * c, ground: "teal", elems: [mark] };
      },
    },
    {
      id: "temple-stacked", name: "西頂廣仁宮 · 竖式", en: "Xiding Guangren Temple · stacked", recommend: "adopt",
      why: "点阵在上、书法在下的竖式组合，不带英文行（含英文的版本已按负责人的决定撤下）；英文名在版面上另行写出。",
      scope: "西頂廣仁宮自身的物料：招牌、官网、二维码分享卡、宫庙名片与文书。",
      spec: [
        `点阵在上，书法「西頂廣仁宮」在下，居中对齐点阵中轴，不带英文行；提案的起点是原稿比例：书法高 ${f(r.nameH)}H，与点阵间距 ${f(r.gap)}H（H = 点阵高）`,
        "配色：VI 青（白底或浅底）；一个底色（L6.7）",
        clearLine,
        size(tallStacked(false)),
      ],
      build: () => stacked(false, "temple-stacked", "西頂廣仁宮 · 竖式"),
    },
    {
      id: "temple-horizontal", name: "西頂廣仁宮 · 横式", en: "Xiding Guangren Temple · horizontal", recommend: "try",
      why: "新提案，原稿没有：给横幅、网页页头、横向招牌用。书法大小与间距沿用竖式的原稿比例，书法垂直居中对齐点阵中线。",
      scope: "西頂廣仁宮的横向版面：横幅、网页页头、门楣横匾、邮件签名。",
      spec: [
        `点阵在左，书法在右；书法高 ${f(r.nameH)}H，与点阵间距 ${f(r.gap)}H（照竖式原稿），中线对齐点阵中线`,
        "不带英文行：英文名在版面上另行写出",
        "配色与一个底色同竖式",
        clearLine,
        `最小：点阵 ${MIN_MM} mm / ${MIN_PX} px 高（整体同高）`,
      ],
      build: () => {
        const mark = elem("mark", c, c, MH, "vi");
        mark.style = "dot";
        const nh = r.nameH * MH, nx = c + MW + r.gap * MH;
        const name = elem("full", nx, c + MH / 2 - nh / 2, nh, "vi");
        return { id: "temple-horizontal", name: "西頂廣仁宮 · 横式", std: "temple-horizontal", w: Math.round(nx + r.nameW * MH + c), h: MH + 2 * c, ground: "white", elems: [mark, name] };
      },
    },
  ];
}
