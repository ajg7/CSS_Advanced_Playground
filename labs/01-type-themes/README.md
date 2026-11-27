# Lab 1: Type Themes

**Concept:** Custom properties (scope, inheritance, fallbacks, `@property`), cascade layers
(`@layer`, `@import ... layer()`), and `:is()` vs `:where()` specificity.
**Shows up in:** every design-token system and light/dark theme, every component that
exposes `--something` as its styling API, and every time a third-party stylesheet's
selectors beat yours.

## The situation
The Pokédex shows one card per Pokémon, and each card should take on its type's color:
the top border, the name, the type pill, the note. Right now the dex uses a "third-party"
UI kit, `vendor.css`, that styles the cards with ID selectors and paints every heading and
note black. You can't edit the kit. Your job: theme every card from **one variable per
type**, make bad or missing data fall back to Normal, and put the kit in a cascade layer so
your theme wins without a single `!important`.

| Type | Color |
|---|---|
| Fire | `#F08030` |
| Water | `#6890F0` |
| Grass | `#78C850` |
| Electric | `#F8D030` |
| Normal (fallback) | `#A8A878` |
| Muted utility | `#6B6B6B` |

The layer order you'll build in 1.4, weakest to strongest:
```
@layer reset, vendor, theme, utilities;

 reset ──▶ vendor ──▶ theme ──▶ utilities ──▶ (unlayered)
 weakest     ▲          ▲           ▲            strongest
             │          │           └── .u-muted beats your theme
             │          └── your type colors beat vendor's #dex rules
             └── vendor.css, pulled in with @import ... layer(vendor)
```
A later layer beats an earlier one **regardless of specificity**. That's the whole trick.

The only files you edit are `lab.css` (milestones) and `art.css` (art challenge).
`lab.html` and `vendor.css` are given. `lab.html` links only `lab.css`, so bringing in
`vendor.css` is your job.

Run `npm run dev` to view the lab at `/labs/01-type-themes/lab.html` while you work.

---

## Milestone 1.1: Tokens and inheritance
**Read:** `concepts.md` §1

Each typed card (`fire`, `water`, `grass`, `electric`) defines `--type-color`. Every card
has a `6px` solid top border in that color, and its `h2` uses that color too.
```powershell
npm test -- 01 --grep @m1.1
```
One test overwrites `--type-color` on a card at runtime and expects the border and the name
to follow. Hard-coding the hex in the border rule won't pass.

## Milestone 1.2: Fallbacks
**Read:** `concepts.md` §2

The card with no `data-type` renders in Normal `#A8A878`. Type pills get a background:
`--pill-color` if the pill sets one, else the card's type color, else Normal.
```powershell
npm test -- 01 --grep @m1.2
```
The water pill sets `--pill-color` inline. It should win over Water's blue.

## Milestone 1.3: Typed properties
**Read:** `concepts.md` §3

Register `--type-color` with `@property` (`<color>`, inherits, initial `#A8A878`) so the
MissingNo card's invalid `12px` falls back to Normal. Then register `--lift` (`<length>`,
**does not** inherit, initial `0px`). On hover, set `--lift: -4px`, move the card by
`--lift`, and transition `--lift` itself over `200ms`.
```powershell
npm test -- 01 --grep @m1.3
```
The test finds the running transition and checks that the property being transitioned is
`--lift`, not `transform`. It also checks that the card's `h2` does not inherit `--lift`.

## Milestone 1.4: Cascade layers
**Read:** `concepts.md` §4–§5

Bring `vendor.css` in with `@import url("vendor.css") layer(vendor)`, so it lives in the layer
named `vendor`. Declare the order with `@layer reset, vendor, theme, utilities;`. Put your theme in `theme` so it beats vendor's ID
selectors, and add a `.u-muted` utility (`color: #6B6B6B`) in `utilities` so it beats
your theme's note color. Every other `.card-note` uses its card's type color.
```powershell
npm test -- 01 --grep @m1.4
```
**Rule for this lab: no `!important` in `lab.css`.** A test reads the file and checks (it also checks for the `@layer` statement).
Other tests check that `vendor.css` is imported into the `vendor` layer and that the layer order matches.
The test also checks the card's padding is `24px`, which proves `vendor.css` actually loaded.

Run the whole lab with `npm test -- 01`.

## Experiment 1: Who wins?
**Read:** `concepts.md` §4–§6 *after* you run it. Predict first.

Open `experiment/index.html` (also linked from the gallery). Four headings, each targeted
by two competing rules: `:is()` vs a later rule, `:where()` vs a later plain rule, an
unlayered rule vs a layered ID rule, and `!important` in two different layers. Before
running anything, write in `attempts/predictions.md` the color each heading ends up and why.
```powershell
npm run experiment -- 01
```
It prints each heading's winning color. Write what actually happened next to each prediction.

## Art challenge: Type Badges
**Read:** `concepts.md` §1–§2 again if you need them.

Draw four type badges in a row in `art.css`, built from **one shared rule**; each badge
sets only its color variable. `art.html` gives you `main#stage` (480×160) and four
`div.badge` elements with `data-type` fire, water, grass and electric. No text, just shapes.

Specs: each badge is a 96px circle with an 8px border in a darker shade of its type color,
evenly spaced across the 480×160 stage, with a soft highlight and a thin inner ring. Derive
the shades with `color-mix()` (previewed here, covered properly in Lab 2) or with translucent
black/white overlays; either passes.

Open the compare view at `/gallery/compare.html?lab=01` (with `npm run dev` running) to put
your live art next to the target with slider, onion-skin and difference modes. Then score it:
```powershell
npm run art -- 01
```
It prints your match % against the target. Pass is 97%. The diff image is written to
`labs/01-type-themes/.art/diff-badges.png`.

## Done?
Answer `quiz.md` in `attempts/quiz-1.md`, then run `/grade lab 1`.
