# 尚未统一 · Open decisions

These differences between the pages and this system were left as they are, for the owner to decide.

- **Xiding App** uses its own `ap-*` kit: 18–24px radii, pill buttons, blur bars and chips, against this system's 3–4px corners.

- **Dot** (settled 2026-11-18): the shared page kit's `xd-dot` (`src/shared/base.css`) is round again, as this system has it. The member page that drew its pillar tags with it is developed in a separate repository, which takes the same fix.

- **Brand teal**: the source VI's teal is `#559895` (`vi-teal`); this system's `brand-teal` is `#628F8A`. One of them should become the brand's teal. The VI's own files (and the `temple.*` files written from them) are drawn in `#589996`, a third value; the adopted 西頂廣仁宮 · 竖式 uses `vi-teal`. Settled for the system's own files on 2026-11-29: every colour comes from `tokens.json` (`npm run tokens:check`), so the `temple.*` files are now drawn in `vi-teal`, `vi-ivory` and `vi-sand`; only the VI record files (`assets/VI`, kept as drawn) carry the drawings' own values. Which teal is the brand's (`brand-teal` or `vi-teal`) is still the owner's choice.

- **VI palette**: red, sand, mauve grey, ivory and charcoal are tokens now but no component uses them; the system still has three inks.

- **Logo** (open questions of the logo standard, `logo.md` L8.8): a partner's logo beside ours, the smallest size of the `ring` and `point` styles, making the mark in embroidery or engraving, and a new lockup (the old ones were removed on 2026-11-28; on 2026-11-29 the owner adopted two regular uses on 组合画布, `logo.md` L5.4: the dots alone and 西頂廣仁宮 · 竖式; the horizontal version is pending).

- **Mark geometry** (settled 2026-11-29, version 3): the owner adopted B+C 推荐稿 (`logo.md` L1.1): the aligned VI balanced top to bottom, its middle-row columns in the golden ratio and running through, its ink box φ (838.06 × 1356). The largest move from version 2 is 32.8 u. Version 2 (the aligned VI, adopted 2026-11-28) is kept in `logo.json` under `retired`, tagged 旧版 · 停用: a reference only. The two PNG files were redrawn at version 3 and approved by the owner on the same day.

- **Mark balance** (settled 2026-11-29): version 2 was mirror-symmetric left to right but not top to bottom (row gap 2–3 109.83 u against 6–7's 174.81; centre of mass 16.94 u above the centre of the ink). 均衡稿 and the golden-ratio proposals (提案 in 西顶点阵) were weighed; the owner chose B+C 推荐稿, now the master. A 黄金节奏 (row gaps 1 : φ : φ²) was not taken.

- **Temple cards**: the business-card editor and the QR share card combine the mark or the VI symbol with 西頂廣仁宮 and a Latin line. They were left as they are on 2026-11-28, when every 西顶 lockup was removed, for the owner to review. On 2026-11-29 the owner adopted 西頂廣仁宮 · 竖式 without a Latin line (`logo.md` L5.5) and withdrew the version with it; the `temple.lockup` files, the QR share card and the card editor still carry the VI's version with the Latin line. Whether they move to the adopted 竖式 is open.

- **QR**: pages draw `xd-qr` per link at build time; it is not a component here.

Recorded by the v1.7 and v1.8 migrations; each stays open until the owner decides.
