# Lab 1 Rubric: Custom Properties and the Cascade

> AJ: don't read this before attempting the quiz. It's for the grader.

Score each question 0–2. **2** = interview-ready (correct, concrete, cost or tradeoff named).
**1** = right idea, missing the mechanism. **0** = wrong or hand-wavy.
Total /12. Lab passes at 9+, with Q4 and Q5 each scoring at least 1.

**Coverage rule:** every question's *Source* must point at `concepts.md` or a lab step.

| # | Source | Full credit requires | Common 1-point answer |
|---|---|---|---|
| 1 | §1, M1.1 | `4px`. `var()` is substituted at computed-value time on the element where it's used, so `.toolbar`'s `--pad` computes to `4px` and the button inherits that finished value, not the recipe `var(--gap)`. Fix: put the `var(--gap)` on the button itself (`--pad: var(--gap)` or `padding: var(--gap)` in the button rule) so it re-resolves there. | Right answer (`4px`) but just "it inherits", with no computed-value-time substitution, or a fix that doesn't move the `var()` |
| 2 | §2, §3, M1.2, M1.3 | The variable is set, so the fallback isn't used. `12px` isn't a color, so the declaration is invalid at computed-value time and becomes `unset`: `color` inherits from the parent. Not `blue`, because that declaration already lost the cascade (IACVT doesn't drop back to an earlier declaration the way a parse error does). Registering `--accent` as `<color>` makes `12px` invalid on `--accent` itself, so `--accent` falls back to the parent's value (it inherits) or `initial-value`, and `color` gets a real color. | Says "it's invalid" but answers `red` or `blue`, or misses that the parent's color is the result |
| 3 | §3, M1.3 | An unregistered custom property is a token stream; the browser can't interpolate between two token streams, so the value flips. Registered as `<length>` it's a number that interpolates, and `transform` just reads `var(--lift)` every frame. `inherits: false`: (1) descendants like the `h2` shouldn't pick up the lift (they get `initial-value` `0px`), (2) performance: changing an inherited property recomputes the whole subtree every frame. | Only one `inherits: false` reason, or "it needs a type" without the interpolation mechanism |
| 4 | §4, §5, M1.4 | `@layer vendor, app;` then `@import url("lib.css") layer(vendor);` at the top, with `.btn` inside `@layer app` (or `.btn` left unlayered, which also wins: unlayered normal declarations beat every layer). Layers are compared before specificity, so `#app`'s ID is never consulted. Goes wrong (any two): `@import` after any other rule is silently ignored; the library's own `!important`s now beat yours, since importance reverses layer order. | Correct layering with no failure mode, or the `@import` placed after other rules |
| 5 | §6, Experiment 1 | A: `:is()` takes the specificity of its most specific argument regardless of which argument matched, so `:is(#hero, .card) h2` is `(1,0,1)` and beats `.card h2` `(0,1,1)` even though it comes earlier. B: `:where()` adds `(0,0,0)`, so `:where(#zone-b) h2` is `(0,0,1)`, a tie with `h2`, and the later plain `h2` wins on order: the ID contributed nothing. Cites the actual result (A crimson, B seagreen). | Gets A or B right but not both, or says `:is()` "uses the argument that matched" |
| 6 | §7, §1, §5 | Component reads documented variables with fallback chains (`background: var(--badge-bg, var(--accent, #A8A878))`), and callers set them on the element, an ancestor, or inline. The component's own rules sit in an early layer or under `:where()`, so a caller's plain class beats them. Tokens on `:root`; a theme is a second set of values for the same names keyed off `[data-theme]` and `prefers-color-scheme` (or `light-dark()` with `color-scheme`), so the toggle flips one attribute: no new CSS and no JS re-render, just a style recalculation and repaint (usually no layout). Names a cost: e.g. a caller's unlayered rule or a library `!important` changes who wins, or variables inherit into nested components. | Custom-property API and themes, but nothing about keeping the component's own rules low (layer or `:where()`) |

## Grader notes
- Probe Q2: "Same card, but `--accent` is registered `<color>` with `inherits: true`, and
  `body` sets `--accent: crimson`. Now what?" (§3 gotcha: a bad value falls back to the
  parent's value, crimson, not `initial-value`.)
- Probe Q4: "Your `.u-muted` utility and your theme rule both set the note's `color`. Which
  wins, and does specificity matter?" (The later layer wins; specificity is never consulted.)
- Q5 is the experiment question: if AJ's `predictions.md` shows he predicted wrong and then
  explains the mechanism correctly here, that's full credit.
- Killer question if total is 9+ (answerable from §4–§6 and Experiment 1): *"A `reset`
  layer has `:where(button) { color: inherit !important; }`. Your `app` layer, declared
  later, has `#checkout button.pay { color: white !important; }`. Which wins, and what does
  specificity have to do with it?"* (The reset wins: both are `!important`, importance
  reverses layer order so the earlier layer wins, and layers are compared before
  specificity, so the ID and `:where()`'s zero never come into it. Same as heading D.)
