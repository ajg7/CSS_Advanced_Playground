# CSS Playground: Infrastructure + Lab 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the CSS Advanced Playground repo (tooling, art scorer, gallery, grading skill) and ship Lab 1 "Type Themes" complete, with its solution and target art on `solutions`.

**Architecture:** A plain Vite dev server serves the repo root. The gallery and every lab are static HTML and CSS. Playwright (Chromium) runs three projects: `labs` (milestone tests), `experiments` (always-pass demos), and `tooling` (tests of the scorer itself). `tools/score-art.js` drives Chromium through Playwright's library API, using its own Vite server, and diffs screenshots against target PNGs with pixelmatch.

**Tech Stack:** Node 24, Vite (vanilla), @playwright/test (Chromium, already installed locally as chromium-1255), pixelmatch, pngjs. Plain ES modules (`"type": "module"`), no TypeScript.

**Spec:** `docs/superpowers/specs/2026-11-27-css-playground-design.md`

## Global Constraints
- Raw CSS only: no Tailwind, Sass, PostCSS or CSS-in-JS anywhere, including the gallery.
- Chromium only. Playwright `deviceScaleFactor: 1`, fixed viewport `1280x800`.
- Tests assert outcomes (geometry, computed values, animation state at time t), never which property produced them, unless the concept is that property.
- No wall-clock sleeps in any test. Use the Web Animations API (`getAnimations()`, `pause()`, `currentTime`, `finish()`).
- Art pass bar defaults to `0.97` match, per-target override in `targets.json`.
- Art markup contains no text.
- `main` never contains solution CSS. `lab.css` and `art.css` on `main` are starters marked `THIS IS YOUR FILE`. Solutions live on `solutions`. Flow is `main` → `solutions` only.
- Only target PNGs travel from `solutions` to `main`.
- Code comments only when absolutely necessary, max 2 lines (AJ's global rule). The `THIS IS YOUR FILE` header is required.
- Dev server port `3200` (strictPort), scorer server port `3201`.

## Review Focus
1. Lab argument given as `1`, `01` or `labs/01` → all resolve to `labs/01-*`. Unknown lab → clear error naming the available labs, exit 1.
2. Running `npm run art` before a target PNG exists (normal on `main` before Task 7) → "no target yet for <name>" message, exit 1, no stack trace.
3. Screenshot size differs from the target PNG → error stating both sizes, not a pixelmatch crash.
4. Port 3200 already in use by a running `npm run dev` → Playwright reuses it (`reuseExistingServer: true`) instead of failing.
5. Gallery compare view for a lab with no `targets.json` or a missing PNG → "No target yet" placeholder, live art still shown.

---

### Task 1: Repo scaffold and tooling

**Files:**
- Create: `package.json`, `vite.config.js`, `playwright.config.js`, `.gitignore`, `tools/tests/smoke.spec.js`

**Interfaces:**
- Produces: npm scripts `dev`, `test`, `experiment`, `art`, `test:tooling`. Playwright projects `labs` (`testMatch: 'labs/*/tests/*.spec.js'`), `experiments` (`'labs/*/experiment/*.spec.js'`), `tooling` (`'tools/tests/*.spec.js'`). `baseURL: http://localhost:3200`.

- [ ] **Step 1:** `git init` in `CSS_Advanced_Playground/`, branch `main`.
- [ ] **Step 2:** Write `package.json` with `"type": "module"` and scripts:
  `dev: vite --port 3200 --strictPort --open /gallery/`, `test: playwright test --project=labs`,
  `experiment: playwright test --project=experiments --reporter=list`, `art: node tools/score-art.js`,
  `test:tooling: playwright test --project=tooling`. Install `vite @playwright/test pixelmatch pngjs` as devDependencies.
- [ ] **Step 3:** Write `vite.config.js` (root `.`, `server.port 3200`, no build config) and `playwright.config.js` (Chromium only, viewport 1280x800, deviceScaleFactor 1, `webServer: { command: 'npx vite --port 3200 --strictPort', url: 'http://localhost:3200', reuseExistingServer: true }`, the three projects above). `.gitignore`: `node_modules/`, `test-results/`, `playwright-report/`, `labs/*/.art/`.
- [ ] **Step 4:** Write `tools/tests/smoke.spec.js` → test `dev server serves the repo root`: `await page.goto('/package.json')` returns status 200.
- [ ] **Step 5:** Run `npm run test:tooling`. Expected: 1 passed.
- [ ] **Step 6:** Commit `chore: scaffold CSS playground tooling`.

### Task 2: Shared helpers and art scorer

**Files:**
- Create: `tools/helpers.js`, `tools/lab-path.js`, `tools/score-art.js`, `tools/tests/score-art.spec.js`, `tools/tests/fixtures/` (red.png, red-copy.png, half.png at 10x10, wrong-size.png at 12x10)

**Interfaces:**
- Produces:
  - `tools/lab-path.js`: `resolveLab(arg: string, root = process.cwd()) -> { dir: string, slug: string }`. Accepts `1`, `01`, `labs/01`, `labs/01-type-themes`. Throws `Error` listing the available slugs on no match.
  - `tools/helpers.js`: `freezeAt(page, ms: number|null) -> Promise<void>` pauses every `document.getAnimations()` and sets `currentTime = ms` (no-op when `ms` is null). `computed(page, selector, prop) -> Promise<string>` returns `getComputedStyle(el).getPropertyValue(prop).trim()`. `rect(page, selector) -> Promise<DOMRect-like>`.
  - `tools/score-art.js`: exports `scoreImages(actual: Buffer, expected: Buffer) -> { match: number, diff: Buffer }` (PNG buffers, pixelmatch threshold `0.1`, `match = 1 - diffPixels/totalPixels`, throws `Error('size mismatch: got WxH, target WxH')`). Exports `loadTargets(labDir) -> { width, height, passAt, targets: [{ name, file, time }] }` reading `targets/targets.json` (`passAt` defaults to 0.97, `time` defaults to null). CLI: `node tools/score-art.js <lab> [--update]`.

- [ ] **Step 1: Write failing tests** in `tools/tests/score-art.spec.js`:
  - `identical images score 1` → `scoreImages(red, redCopy).match === 1`
  - `half-different image scores 0.5` → `half.png` is red on the left 5 columns and blue on the right 5 → `match === 0.5`
  - `size mismatch throws with both sizes` → message contains `10x10` and `12x10`
  - `resolveLab accepts 1, 01 and labs/01` → all return slug `01-type-themes` (run after Task 4 creates the folder; until then, create a temp `labs/01-type-themes/` in the test via `fs.mkdtemp` and pass a `root` option: `resolveLab(arg, root = process.cwd())`)
  - `resolveLab rejects unknown lab listing available ones` → `resolveLab('99')` throws a message containing `01-type-themes`
  - `loadTargets applies defaults` → a fixture json without `passAt`/`time` yields `0.97` and `null`
- [ ] **Step 2:** Run `npm run test:tooling`. Expected: these fail (modules not found).
- [ ] **Step 3:** Implement the three modules. CLI flow: resolve lab → `loadTargets` → start Vite with `createServer({ server: { port: 3201, strictPort: true } })` → launch Chromium (viewport = targets width/height, deviceScaleFactor 1) → `goto /labs/<slug>/art.html` → wait for `document.fonts.ready` → for each target: `freezeAt(time)`, screenshot `#stage` → if `--update`, write `targets/<file>`; otherwise, if the target file is missing print `no target yet for <name>` and exit 1, else score, write `labs/<slug>/.art/diff-<name>.png`, print `<name>: 98.4% (pass ≥ 97%) PASS|FAIL`. Exit code 0 only if all pass. Always close the browser and server in `finally`.
- [ ] **Step 4:** Run `npm run test:tooling`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: art scorer and shared test helpers`.

### Task 3: Gallery

**Files:**
- Create: `gallery/index.html`, `gallery/compare.html`, `gallery/gallery.css`, `gallery/labs.js`, `gallery/compare.js`, `tools/tests/gallery.spec.js`

**Interfaces:**
- Consumes: `labs/<slug>/art.html`, `labs/<slug>/targets/targets.json`, `labs/<slug>/lab.html`, `labs/<slug>/experiment/index.html` (URLs only).
- Produces: `gallery/labs.js` exports `labs: [{ num: '01', slug: '01-type-themes', title: 'Type Themes', topic: string, status: 'open' | 'soon' }]`. All seven labs listed, plus the capstone. Only 01 is `open`. Compare URL: `/gallery/compare.html?lab=01`.

Load the `frontend-design` skill before writing the gallery CSS. The look is Claude's call, but it must look deliberate and be built with modern raw CSS (custom properties, `:has()`, nesting, `color-mix()`).

- [ ] **Step 1: Write failing tests** in `tools/tests/gallery.spec.js`:
  - `index lists all labs with status` → 8 `.lab-card` elements, 1 with `[data-status="open"]`, its link points to `compare.html?lab=01`
  - `compare shows live art and target` → `iframe#live` src ends with `/labs/01-type-themes/art.html`, `img.target` src ends with `badges.png` (skip with `test.skip` when the PNG doesn't exist yet, checked by `fetch` status)
  - `difference mode applies mix-blend-mode` → click `[data-mode="difference"]` → computed `mix-blend-mode` of the top layer is `difference`
  - `onion mode opacity follows slider` → set `input#opacity` to `0.3` → top layer computed opacity `0.3`
  - `missing target shows placeholder` → `compare.html?lab=02` shows `.no-target` visible
- [ ] **Step 2:** Run `npm run test:tooling`. Expected: gallery tests fail.
- [ ] **Step 3:** Build the gallery. Compare modes: `slider` (top layer `clip-path: inset(0 calc(100% - var(--reveal)) 0 0)` driven by a range input that sets `--reveal`), `onion` (opacity), `difference` (`mix-blend-mode: difference` at full opacity). The live iframe and target sit stacked at the target's exact `width`/`height` from `targets.json`. A time picker (shown only when any target has a non-null `time`) calls the same freeze logic as `freezeAt` on `iframe.contentDocument` (same origin). Links to `lab.html` and `experiment/index.html`.
- [ ] **Step 4:** Run `npm run test:tooling`. Expected: pass (target-image test skipped until Task 7).
- [ ] **Step 5:** Commit `feat: gallery with slider, onion and difference compare`.

### Task 4: Lab 1 markup, starters and teaching content

**Files:**
- Create in `labs/01-type-themes/`: `lab.html`, `vendor.css`, `lab.css` (starter), `art.html`, `art.css` (starter), `targets/targets.json`, `README.md`, `concepts.md`, `attempts/predictions.md` (empty template)

**Interfaces:**
- Produces the contract the tests rely on (AJ never edits HTML):
  - `lab.html` links **only** `lab.css`. `main#dex` contains five `article.card`: `data-type` = `fire`, `water`, `grass`, `electric`, and one with no `data-type`, plus `article.card[data-type="missingno"][style="--type-color: 12px"]`. Each card has `h2`, `span.type-pill`, `p.card-note`. The water card's pill has `style="--pill-color: #705898"`. The grass card's note also has class `u-muted`.
  - `vendor.css` (given, "third-party"): `#dex .card h2 { color: #000; }`, `#dex .card { padding: 24px; font-family: system-ui; }`, `#dex .card .card-note { color: #000; }`.
  - Type colors: fire `#F08030`, water `#6890F0`, grass `#78C850`, electric `#F8D030`, normal (fallback) `#A8A878`. Muted utility color `#6B6B6B`.
  - `art.html`: `main#stage` (480x160) containing four `div.badge` with `data-type` fire/water/grass/electric. Links only `art.css`.
  - `targets/targets.json`: `{ "width": 480, "height": 160, "targets": [{ "name": "badges", "file": "badges.png" }] }`.

- [ ] **Step 1:** Write the HTML, `vendor.css`, `targets.json`, and starters. Each starter `.css` is exactly: `/* THIS IS YOUR FILE — Lab 1: Type Themes. See README.md. */`.
- [ ] **Step 2:** Write `README.md` in the C# lab format (concept, "Shows up in", situation, a diagram of the cascade layers, "the only files you edit"), with milestones:
  - **1.1 Tokens and inheritance** (§1). Each typed card defines `--type-color`. The card has a `6px` solid top border, and its `h2` uses that color. Command: `npm test -- 01 --grep @m1.1`.
  - **1.2 Fallbacks** (§2). The untyped card renders normal `#A8A878`. Pills use `--pill-color` if set, else the type color, else normal.
  - **1.3 Typed properties** (§3). Register `--type-color` (`<color>`, inherits, initial `#A8A878`) so the MissingNo card's invalid `12px` falls back to normal. Register `--lift` (`<length>`, **does not** inherit, initial `0px`), and on hover translate the card by `--lift: -4px`, transitioning `--lift` itself over 200ms.
  - **1.4 Cascade layers** (§4–§5). Bring `vendor.css` in with `@import ... layer(vendor)`, order `reset, vendor, theme, utilities`, make your theme beat vendor's ID selectors, and make `.u-muted` beat your theme. **Rule for the lab: no `!important` in `lab.css`.**
  - Experiment 1, Art challenge (four type badges built from one shared rule plus one variable per type), Quiz.
- [ ] **Step 3:** Write `concepts.md` §1–§7: custom properties are real properties (cascade, inheritance, computed-value time); `var()` fallbacks and invalid-at-computed-value-time; `@property` (syntax, inherits, initial-value, why registration makes them animatable); the cascade's sort order (origin and importance, context, layers, specificity, order); `@layer` and `@import layer()` (the `@import`-must-come-first gotcha, unlayered styles beating layered ones, `!important` reversing layer order); `:is()` vs `:where()` specificity; **§7 Translate it**: design tokens and theming on the Astro site, components that expose custom properties as their styling API, and layering a third-party stylesheet.
- [ ] **Step 4:** Commit `feat(lab1): markup, starters and teaching content`.

### Task 5: Lab 1 milestone tests

**Files:**
- Create: `labs/01-type-themes/tests/lab.spec.js`

**Interfaces:**
- Consumes: `computed`, `rect` from `tools/helpers.js`. The markup contract from Task 4.

- [ ] **Step 1: Write the tests** (`test.describe` blocks tagged in their titles):
  - `@m1.1 each type card shows its color` → for fire/water/grass/electric: card `border-top-color` and `border-top-width` = `rgb(...)` of the hex and `6px`. `h2` `color` = the same.
  - `@m1.1 the color flows from the variable` → `card.style.setProperty('--type-color', 'rgb(1, 2, 3)')` on the fire card → its `h2` color and border become `rgb(1, 2, 3)`.
  - `@m1.2 untyped card uses normal` → border and `h2` = `rgb(168, 168, 120)`.
  - `@m1.2 pill uses pill-color, then type, then normal` → water pill background `rgb(112, 88, 152)`, fire pill `rgb(240, 128, 48)`, untyped pill `rgb(168, 168, 120)`.
  - `@m1.3 invalid type color falls back to normal` → MissingNo card border `rgb(168, 168, 120)`.
  - `@m1.3 hover transitions --lift` → hover the fire card → one of `card.getAnimations()` has `transitionProperty === '--lift'` → `finish()` it → card `rect().top` is exactly 4px less than before the hover.
  - `@m1.3 --lift does not inherit` → while hovered and finished, the `h2`'s `--lift` reads `0px`.
  - `@m1.4 vendor styles are layered in` → card `padding-top` is `24px` (proves vendor loaded) **and** the fire `h2` color is still `rgb(240, 128, 48)`.
  - `@m1.4 utilities beat theme` → `.u-muted` color `rgb(107, 107, 107)`. Every other `.card-note` uses its card's type color.
  - `@m1.4 no !important` → `fs.readFileSync(lab.css)` does not contain `!important`.
- [ ] **Step 2:** Run `npm test -- 01`. Expected: every test FAILS on the starter, each with a readable message (use `expect(..., 'fire h2 should use --type-color').toBe(...)`).
- [ ] **Step 3:** Commit `test(lab1): milestone tests`.

### Task 6: Lab 1 experiment, quiz and rubric

**Files:**
- Create: `labs/01-type-themes/experiment/index.html`, `experiment/experiment.css`, `experiment/experiment.spec.js`, `quiz.md`, `rubric.md`, and the experiment's section in `attempts/predictions.md`

- [ ] **Step 1:** Write the experiment "Who wins?": four headings `#a`–`#d`, each targeted by two competing rules, covering: (a) `:is(#x, .card) h2` vs `.card h2` declared later; (b) `:where(#x) h2` vs a plain `h2` declared earlier; (c) an unlayered `h2` vs a layered `#x h2`; (d) `!important` in an earlier layer vs `!important` in a later layer. Each rule sets a distinct named color. `predictions.md` asks for the winning color of each heading and why.
- [ ] **Step 2:** `experiment.spec.js` → test `who wins` loads the page, reads each heading's color, maps it back to its name, and prints a table with `console.log`. Always passes. Run `npm run experiment -- 01`. Expected: 1 passed, table printed.
- [ ] **Step 3:** Write `quiz.md` (6 questions, including one "translate it" question about theming a component library) and `rubric.md` (0–2 per question, total /12, pass at 9+, Source column tracing every question to a `concepts.md` § or a milestone/experiment, grader notes, killer question). Same format as the C# playground's lab 1.
- [ ] **Step 4:** Commit `feat(lab1): experiment, quiz and rubric`.

### Task 7: Lab 1 solutions and target

**Files:**
- On `solutions`: modify `labs/01-type-themes/lab.css`, `art.css`. Create `targets/badges.png`.
- On `main`: add `targets/badges.png` only.

- [ ] **Step 1:** `git switch -c solutions`. Write the reference `lab.css` using `@layer`, `@import url(vendor.css) layer(vendor)`, both `@property` rules, nested `var()` fallbacks. No `!important`.
- [ ] **Step 2:** Run `npm test -- 01`. Expected: all pass.
- [ ] **Step 3:** Write the reference `art.css`: one `.badge` rule (96px circle, type-color fill, 8px border in `color-mix(in oklch, var(--type-color), black 30%)`, a `::before` highlight, a `::after` inner ring), with each `[data-type]` setting only `--type-color`. The four sit evenly spaced and centered in the 480x160 stage.
- [ ] **Step 4:** Run `npm run art -- 01 --update`, then `npm run art -- 01`. Expected: `badges: 100.0% PASS`. Run it twice more to confirm the render is deterministic (100% each time).
- [ ] **Step 5:** Commit on `solutions` `solution(lab1): reference lab.css, art.css and target`.
- [ ] **Step 6:** `git switch main`, `git checkout solutions -- labs/01-type-themes/targets/badges.png`, commit `feat(lab1): target art`. Then `git switch solutions && git merge main` (one-way sync) and `git switch main`.
- [ ] **Step 7:** On `main`, run `npm run test:tooling` (the gallery's target test now runs) and `npm run art -- 01`. Expected: tooling all green. Art reports a low match with FAIL, not a crash.

### Task 8: Repo docs and grading skill

**Files:**
- Create: `CLAUDE.md`, `README.md`, `docs/curriculum.md`, `.claude/skills/grade/SKILL.md`

- [ ] **Step 1:** `CLAUDE.md`: mirror the C# playground's (tutor and grader, never solutions on `main`, one-way branch flow, escalating hints, grading rules, assess only what's covered, record results), adapted to two "your files" per lab, outcome-based tests, art targets, and the stack and conventions above.
- [ ] **Step 2:** `README.md`: requirements (Node 24, `npm install`, `npx playwright install chromium`), the lab table (all 8, with 1 open), layout, and "working a lab" (dev server and gallery, milestone tests, experiment, art scoring, quiz and `/grade`).
- [ ] **Step 3:** `docs/curriculum.md`: the 7 labs and capstone from the spec, each with its topics, art-challenge idea and status (Lab 1 `ready`, others `planned`).
- [ ] **Step 4:** `.claude/skills/grade/SKILL.md`: adapted from the C# version (CSS interviewer persona; check milestones with `npm test -- NN`; probe "what breaks if…", specificity and cascade reasoning, performance (what triggers layout or paint, compositor-only animation), and accessibility (`prefers-reduced-motion`, contrast)). Same logging format.
- [ ] **Step 5:** Commit `docs: CLAUDE.md, README, curriculum and /grade skill`. Merge `main` into `solutions`.

### Task 9: Verify end to end

- [ ] **Step 1:** On `main`: `npm run test:tooling` all pass. `npm test -- 01` all fail with readable messages. `npm run experiment -- 01` passes and prints the table.
- [ ] **Step 2:** On `solutions`: `npm test -- 01` all pass. `npm run art -- 01` 100%.
- [ ] **Step 3:** Back on `main`, `npm run dev`. Open the gallery in the browser pane, open Lab 1 compare, and click through slider, onion and difference with a screenshot of each. Check at mobile width (375px) that the gallery has no horizontal scroll.
