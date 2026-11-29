# 标识规范 · Logo standard

This is the rule for every use of the 西顶 logo, by agents and by people: on a page, a card, a deck, a poster, an avatar or a sign. Every rule has a number (L1, L2, …): cite it in a pull request or a review. Where another file says less, this file holds; where another file disagrees, correct that file. `npm run test` checks this file against the system: every logo asset is named here, the approved pairs are the bundle's `Xiding.PRESETS`, the tokens it cites exist, and no lockup is left anywhere.

## L1 · What the logo is

1. The logo is the dot mark in the `dot` style: 40 circles in 32 marks on 8 rows, mirrored about a centre axis. Its geometry is the master, version 3, adopted by the owner on 2026-11-29: B+C 推荐稿 (the recommended version). It starts from the designer's vector (the VI's 32 dot shapes) made mirror-symmetric about x = 600 with level rows and aligned columns; it is balanced top to bottom (each row gap equals its mirror, 253.24 · 142.32 · 167.04 · 177.84 · 167.04 · 142.32 · 253.24, so the centre of mass is the centre of the ink); in the middle rows the outer column gap is φ times the inner one, and the outer rows' inner columns stand on the pairs, so the columns run straight through; and its ink box is φ tall to 1 wide (838.06 × 1356). Ink height 1356 (`mark-dot` radius, `mark-pair` half-distance). The version it replaced is kept in `logo.json` under `retired`, tagged 旧版 · 停用 (old version, do not use): a reference only, never drawn or copied. It has one source, `design-system/logo.json`, and one editor, 西顶点阵 (`src/dots/`, L1.6). Every copy of the mark is written from that file by `npm run logo:apply` (`tools/logo.ts`): `Xiding.mark()` and the bundle, `markSvg()` in the pages, the business-card editor, the QR share card, the `mark-*` tokens, the files in Logos and Temple and the component previews. `npm run check` fails if any copy differs from it (`npm run logo:check`).
2. It stands for 西顶文化 (Xiding) and for each of its three brands, 西顶艺术, 西顶新知 and 西顶时光. There is one mark: no brand has a mark of its own.
3. The mark has no lockup. On 2026-11-28 the owner removed every combination of the mark with a name: the stacked and wide lockups, the brand lockups, the typed 西顶 wordmarks, the typed name rows and the brand row on the business-card front. The mark stands alone, with one exception the owner adopted on 2026-11-29 for the temple's own material: 西頂廣仁宮 · 竖式 (L5.5).
4. `ring` (the studio's Circle) and `point` draw the same points lighter. They are graphics for large, quiet uses (a pattern, a watermark, a cover) and do not replace the logo.
5. 西頂廣仁宮 (Xiding Guangren Temple) has its own identity, the VI in `brand/xiding-guangren-vi/`: the same symbol with a calligraphic 西頂廣仁宮 and a Latin name. Its files are the source record, kept as drawn: `vi.logo-symbol`, `vi.logo-lockup`, `vi.logo-lockup.teal`, `vi.logo-lockup.white`, `vi.logo-lockup.ivory`, `vi.logo-lockup.sand`, `vi.chinese-wordmark`, `vi.chinese-wordmark.teal`, `vi.chinese-wordmark.white`, `vi.chinese-wordmark.ivory`, `vi.chinese-wordmark.sand`, `vi.english-wordmark`, `vi.color-palette`. The VI draws its symbol as a square of colour with the dots cut out, a second background (L6.7), so its symbol and lockup are used without the square: `temple.lockup.teal`, `temple.lockup.white`, `temple.lockup.ivory`, `temple.lockup.sand`, `temple.symbol.teal`, `temple.symbol.white`, `temple.symbol.ivory`, `temple.symbol.sand` (the VI's frame with the master's dots, written by `npm run logo:apply`). They are the VI's record, with its Latin line; the standard for new temple material is the adopted 西頂廣仁宮 · 竖式 (L5.5), which has none. Whether these files and the QR share card move to it is open (尚未统一 · Open decisions). The business-card editor (`cards/xiding-card/`) and the QR share card (`cards/xiding-qr/`) draw the same master dots from `logo.json`; how they combine them is still to be reviewed (尚未统一 · Open decisions).
6. The mark and its uses are changed in one place. In 西顶点阵's 点阵 tab the owner adjusts the dots; in its 组合画布 (combination canvas) the owner arranges how the mark is used with other elements (L5.4). 保存为最新 (save as latest) keeps both in the editor's shared store, which only the owner and editors can write. An agent then applies the latest save to the repository: it reads the store, runs `npm run logo:apply -- --from <file>`, has a person look at any redrawn PNG (`npm run logo:apply:png`) and record its hash, runs `npm run check`, and opens a pull request. Nothing else holds a copy of the mark's points: no points file, no simulator, no second editor.

## L2 · Choose the file

Refer to an asset by its id in `design-system.json`, never by file name.

| Use | Take |
| --- | --- |
| The logo, first choice: white dots on a teal field | `logos.mark.teal-dot` (SVG), `logos.mark.teal-dot.png` where only a picture file is taken |
| The logo on white or `paper` | `logos.mark.ink-dot`; with no field, `logos.mark.ink-dot-transparent` |
| The logo on black | `logos.mark.night-dot` |
| The logo with no field, on `brand-teal` or black | `logos.mark.night-dot-transparent` |
| The logo in teal on white, with no field | `logos.mark.tealInk-dot-transparent` |
| Avatar, app icon, 公众号 | `logos.avatar.teal` (SVG), `logos.avatar.teal.png` (1024 × 1024) |
| Pattern, watermark, cover graphic | `logos.mark.ink-ring`, `logos.mark.night-ring`, `logos.mark.tealInk-ring`, `logos.mark.ink-point`, `logos.mark.night-point` |
| A page header, a cover, a slide | the mark alone: `Xiding.mark()`, or `markSvg()` in the pages (`src/shared/mark.ts`) |
| The source points and adopted combinations | `design-system/logo.json` (edited only in 西顶点阵, L1.6) |

1. Use SVG on screens and in print. Use a PNG only where a picture file is the only thing taken.
2. Copy a logo file out of `design-system/` only with a test that keeps the copy equal to the source, as `npm run logo:check` does for every copy `tools/logo.ts` writes (`cards/xiding-qr/web/src/mark-data.ts` among them).
3. Never trace, redraw or rebuild the mark from a picture. Draw it from `logo.json` with `Xiding.mark()` or `markSvg()`.

## L3 · Colour

1. Four colourways, and no others: `teal` (white on `brand-teal`, the first choice), `ink` (black on white), `night` (white on black), `tealInk` (teal on white).
2. The approved colourway and style pairs. Use these eight and no others:

| Colourway | Style | Asset |
| --- | --- | --- |
| `teal` | `dot` | `logos.mark.teal-dot` |
| `ink` | `dot` | `logos.mark.ink-dot` |
| `night` | `dot` | `logos.mark.night-dot` |
| `ink` | `ring` | `logos.mark.ink-ring` |
| `ink` | `point` | `logos.mark.ink-point` |
| `night` | `ring` | `logos.mark.night-ring` |
| `tealInk` | `ring` | `logos.mark.tealInk-ring` |
| `night` | `point` | `logos.mark.night-point` |

3. The mark is one ink on one flat field. With `ink` and `ground`, pass only `brand-teal`, `brand-black`, `brand-white`, or `currentColor` where the text colour is `ink` on `paper` or `surface`.
4. Choose the colourway for the ground. A colourway never names a brand.
5. Never: a fourth or fifth colour, a tint, transparency, a gradient, an outline, a shadow, a glow, two inks in one mark.
6. The brand teal is an open decision: the system's `brand-teal` and the VI's `vi-teal` differ (尚未统一 · Open decisions). Until the owner decides, the 西顶 mark uses `brand-teal`; the VI files keep their own teal.

## L4 · Clear space and size

1. Keep `mark-clear` free on every side of the mark: 140 of its 1356 units of `mark-height`, about a tenth of its height. Nothing enters it: no text, edge, rule, photograph or other logo.
2. The files in Logos and every `Xiding.mark()` drawing already include the clear space. A drawing with `transparent`, `ground: 'none'` or `tight` sits in a layout that keeps that room empty.
3. Smallest size of the logo: 9.5 mm tall in print, 24 px tall on screen, in `dot`. Below that the paired dots close up.
4. `ring` and `point` are drawn large only. Below the size where their lines and points read, use `dot`.
5. Scale the mark as a whole. Keep `size` at 1 for the logo; other sizes are for the mark studio and the dot editor.

## L5 · Names beside the mark

1. No lockup: never set 西顶, XIDING, 西頂廣仁宮, a brand name, a tagline or a date beside the mark as one unit, in any face, the VI's calligraphy included. The one exception is an adopted regular use (L5.4, L5.5), drawn only from its file.
2. Where a page needs the name, the mark carries it as its accessible name (`title`), and the name is written as ordinary text elsewhere on the page, outside the mark's clear space.
3. Brands are named in words: the BrandRow (`Xiding.brandRow()`), the pillars and the pages' text. A brand never gets its own mark or a recoloured mark.
4. How the mark is combined with other elements comes only from 西顶点阵's 组合画布 (combination canvas). A combination is a study until the owner saves it there and it is applied into `logo.json` (`combinations`, L1.6); then it is added to this standard before any file uses it. The regular uses proposed for that decision are in the canvas's 品牌手册 · 常规用法 (brand book · regular usage, `src/dots/standards.ts`), built from the mark and the VI lockup's own proportions: (1) the primary logo, dots only; (2) 西頂廣仁宮 stacked; (3) 西頂廣仁宮 horizontal (a new proposal). The stacked version with the Latin name was withdrawn by the owner on 2026-11-29. The owner adopts, rejects or leaves each pending there; the decisions are kept in the editor's store (`latest/usage`) and applied to `logo.json` (`usage`), which keeps the combinations of the adopted standards only. Adopted on 2026-11-29: (1) and (2) (`logo.json` version 2). Pending: (3). Every adopted use is in 西顶点阵's 资产合集 (collection) as ready-to-use SVG and PNG files, cropped to its clear space, with and without its field.
5. 西頂廣仁宮 · 竖式, as adopted (the `temple-stacked` combination in `logo.json`): the mark above 西頂廣仁宮 in the VI's calligraphy, centred on the mark's axis, with no Latin line. The calligraphy is 0.21 H tall and 1.18 H wide, 0.27 H below the mark (H, the mark's ink height). VI teal (`vi-teal`) on white; one background (L6.7). Clear space: `mark-clear` of the mark around the whole (L4.1). Smallest size: the mark at 9.5 mm / 24 px, the whole 14.1 mm / 36 px tall (L4.3). Only for the temple's own material (L1.5); write the Latin name, where needed, as ordinary text outside the clear space.

## L6 · Placement

1. The mark stands upright and whole, all 40 dots in place, on a flat field of `brand-teal`, `brand-black` or `brand-white` (or `paper`).
2. One field per view carries the mark. On a composed cover or hero it may be drawn large and cropped by the field's edge, clear of the headline (自在 · The art layer). The logo in a header, footer, card, avatar or sign is never cropped.
3. The mark sits on a flat field beside a photograph, never on the photograph.
4. Dots never drift out of the mark or scatter: `Xiding.scatter()` only with `spread: 0` and no `strays` (decided by the owner on 2026-11-18).
5. The mark may assemble once, dot by dot, with `Xiding.assemble()` or `markSvg({ assemble: true })`; after that it holds still. With reduced motion set, it appears in place.
6. Give the mark an accessible name: `title` (default "Xiding mark"), or `alt` on an `<img>`.
7. One background (decided by the owner on 2026-11-28). The dots sit directly on one flat field: never on a square, plate, box or band of a second colour laid over another ground, as the VI's symbol is drawn. A field that runs to the edges of the page, card, sign or avatar is the one background; the square avatar is such a field.

## L7 · Never

1. Stretch, squash, rotate, slant, mirror or skew the mark.
2. Add, remove, move, resize or re-space a dot, or join the mark to another shape.
3. Recolour it outside L3, or put it on a pattern, a gradient or a photograph.
4. Put it in a badge, a circle or a frame. The square avatar (`logos.avatar.teal`) is the one container.
5. Make a mark for a brand, a product line, an event or a partner.
6. Combine it with a name, the VI's calligraphy or the VI lockup, except as an adopted regular use (L5.4, L5.5).
7. Put another logo inside its clear space.
8. Use the dot mark as an emoji or an icon in running text. The pair dot (`Xiding.brandRow()`) is the separator; the 56 px action dot is a dot, not the mark.

## L8 · For agents: before you ship

1. Every logo comes from an asset id in L2 or from `Xiding.mark()` / `markSvg()`, with an approved pair (L3.2).
2. The clear space is empty and the logo is at least 9.5 mm tall in print or 24 px on screen (L4).
3. No CSS or SVG transform, filter, opacity, mask or blend changes the mark: only uniform scaling and placement.
4. No name is set beside the mark as one unit, except an adopted regular use taken from its file (L5).
5. The temple's files appear only on its own material, without the square (L1.5).
6. One background: no square, plate or box of a second colour behind the dots (L6.7).
7. To see the mark measured, or to try the position and size of each mark against the designer's vector, open 西顶点阵 (`src/dots/`). An edit there changes no logo file until the owner saves it as latest and an agent applies it (L1.6).
8. Where this standard is silent (a partner's logo beside ours, embroidery or engraving, a new lockup), do not invent a rule: ask the owner, and record the question in 尚未统一 · Open decisions until it is settled.
