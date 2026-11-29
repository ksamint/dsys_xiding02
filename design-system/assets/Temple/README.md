# Temple

西頂廣仁宮's lockup and symbol from the VI, without the square. The VI draws its symbol as a square of colour with the
dots cut out of it, so wherever it is placed the mark carries a second background. The owner's rule (2026-11-28,
`logo.md` L6.7) is one background: these files keep the VI's frame and its outlines of 西頂廣仁宮 and Xiding Guangren
Temple, draw the master's 40 dots (`design-system/logo.json`) where the square's dots were, and drop the square, so
the dots are drawn in the ink on whatever single field holds them.

Written from `brand/xiding-guangren-vi/brand-assets/logo-lockup-*.svg` with the master's dots from `design-system/logo.json` by `npm run logo:apply` (`tools/logo.ts`);
`npm run logo:check` fails if they drift. Use them for the temple's own material only (`logo.md` L1.5).

- `xiding-temple-lockup-teal.svg` — The symbol's dots over 西頂廣仁宮 and Xiding Guangren Temple, in the VI teal. For white and light grounds.
- `xiding-temple-lockup-white.svg`, `-ivory.svg`, `-sand.svg` — The same in white, ivory and sand. For dark grounds.
- `xiding-temple-symbol-teal.svg`, `-white.svg`, `-ivory.svg`, `-sand.svg` — The dots alone, in the square's own frame (its clear space).
