# CSS Advanced Playground: Design

Date: 2026-11-27. Status: awaiting AJ's approval.

## Intent
A project-based learning repo for advanced **raw CSS** (no Tailwind, no preprocessors),
built like the C#, DSA and System Design playgrounds: numbered, Pokémon-themed labs, with
Claude as tutor and grader and AJ writing all lab CSS. There are two goals:
1. **CSS art**, like what people post on CodePen: drawing with gradients, shadows, clip-paths
   and animation.
2. **Transfer to real frontend work** (the Astro personal site and future projects):
   variables, modern selectors, layout and motion that hold up in production.

AJ already writes plain CSS and has used styled-components. He has written keyframes
before but is out of practice. The labs skip the basics and treat animation as a refresher
that then goes deep.

## Goals
- Seven labs, plus a capstone, covering custom properties, CSS functions and math, advanced
  selectors, drawing with CSS, transitions, keyframes, and modern CSS for real projects.
- Each lab is assessed three ways, matching the sibling repos: **behavior tests** you make
  green, an **experiment** you predict before running, and a **graded quiz**. Each lab also
  ends with one **match-the-target art challenge**.
- A light gallery app for viewing your work next to the target.

## Non-goals
- Not a CSS framework course. No Tailwind, Sass, CSS-in-JS or PostCSS.
- No in-app test runner, quiz UI or database (that is the DSA playground's approach, which
  was rejected here as too much app).
- No cross-browser matrix. Chromium only, since several modern features are newest there.
- JavaScript is not taught. The few labs that need JS (view transitions) ship it as given code.

## Anti-goals (failure even if it "works")
- Tests that force one exact property value when several correct CSS answers exist. Tests
  check **outcomes** (rendered geometry, computed results, animation state at time *t*),
  not which property produced them, unless the concept *is* that property.
- Flaky visual tests. Every screenshot is deterministic.
- Art targets that a pixel score accepts but that teach nothing. Each target is chosen to
  need that lab's concepts.

## Approaches considered
| | Approach | Trade-off |
|---|---|---|
| A | Files only, Vite and Playwright from the terminal | Fewest parts, but comparing art to the target is painful |
| B | Full TanStack Start app, like the DSA playground | Polished, but most of the effort goes into the app, not the CSS |
| **C** | **Plain files plus a small vanilla gallery with overlay and onion-skin compare** | **Chosen.** Almost as simple as A, and the visual compare is what makes the art targets teach |

AJ picked C (Claude's recommendation).

## Decided with AJ
- Assessment: behavior tests **and** a match-the-target art piece in every lab.
- Raw CSS only.
- Curriculum (lab names and topics):
  1. **Type Themes:** custom properties (scope, inheritance, fallbacks, `@property`), cascade layers (`@layer`), `:where()` for zero specificity.
  2. **Stat Wheel:** `calc()`, `clamp()`, `min()`/`max()`, `round()`/`mod()`, `oklch()`, `color-mix()`, relative color syntax, `sin()`/`cos()`.
  3. **Party Picker:** `:has()`, `:is()`, `:where()`, `:not()`, `:nth-child(An+B of S)`, `~` and `+` combinators, `::before`/`::after`, form-state pseudo-classes. No JS.
  4. **One-Div Art:** layered gradients (linear, radial, conic, repeating), stacked `box-shadow`, `clip-path`, `mask`, `aspect-ratio`, pseudo-element shapes, `filter`.
  5. **Evolution Card:** transitions (per-property, `cubic-bezier()`, `linear()` easing, delays), `@starting-style`, `transition-behavior: allow-discrete`, animating to and from `display: none`.
  6. **Sprite Walk:** `@keyframes`, the `animation` shorthand, `fill-mode`, `direction`, `steps()` sprite sheets, layering animations, `animation-composition`, `prefers-reduced-motion`.
  7. **Pokédex Entry:** nesting, container queries and units, scroll-driven animations, view transitions, anchor positioning.
  - **Capstone:** a full animated scene that uses all of the above.

## Repo layout (Claude's calls, following the sibling repos)
```
CSS_Advanced_Playground/
  CLAUDE.md  README.md  PROGRESS.md (created on first grade)
  package.json          vite, @playwright/test, pixelmatch, pngjs
  vite.config.js        multi-page; serves gallery/ and labs/
  playwright.config.js  chromium, fixed viewport, deviceScaleFactor 1
  gallery/              index.html, compare.html, gallery.css, compare.js (all Claude's)
  tools/score-art.js    renders art and diffs it against the target PNGs
  tests/helpers.js      shared Playwright helpers (freeze animation at t, read geometry)
  docs/curriculum.md    lab map and status
  labs/NN-<topic>/
    README.md           situation, milestones, commands
    concepts.md         §-sections the milestones and rubric reference
    lab.html            given markup for the milestones (do not edit)
    lab.css             THIS IS YOUR FILE (milestones)
    art.html            given markup for the art challenge (do not edit)
    art.css             THIS IS YOUR FILE (art)
    targets/*.png       reference renders, plus targets.json (size, timestamps, pass bar)
    experiment/         given demo HTML+CSS, plus experiment.spec.js that prints findings
    tests/lab.spec.js   behavior tests tagged @m1.1, @m1.2, ...
    quiz.md  rubric.md  attempts/ (predictions.md, quiz-N.md, log)
  .claude/skills/grade/ adapted from the C# playground's /grade
```
**Two "your files" per lab** (`lab.css`, `art.css`) is a deliberate change from the
one-file convention: the milestone CSS and the art are unrelated stylesheets, and keeping
them apart stops the art scoring from depending on milestone work.

## How each part works
**Behavior tests (Playwright, Chromium).** Run with `npm test -- labs/01 --grep @m1.2`.
They load `lab.html` and assert outcomes: `getBoundingClientRect()` geometry, `getComputedStyle()`
for resolved values (computed colors, resolved custom properties), how the page responds to
state (`:hover`, `:checked`, container width), and so on. Animation and transition tests stay
deterministic by using the Web Animations API: `document.getAnimations()`, then pausing and
setting `currentTime` to sample the state at exact times. Tests never sleep on wall-clock time.

**Art scoring.** `npm run art -- 01` screenshots `art.html` at the size in `targets.json`
and pixel-diffs it against each target PNG with pixelmatch. It prints a match percentage per
target and an overall pass or fail. The pass bar defaults to **97%** match, adjustable per
target. Animated targets (labs 5, 6 and the capstone) are compared at several timestamps,
freezing animations through `getAnimations()`. Lab 7's target is compared at two container
widths. The art markup avoids text, so font rendering can't cause flakiness. It also writes a
`diff.png` you can open.

**Targets.** Claude builds the reference art on the `solutions` branch, renders it with the
same script, and commits **only the PNGs** to `main`. The designs are original simple shapes
inspired by Gen 1 (Poké Ball, Pokédex lens, type badges, a shape-built Pokémon). They are not
traced official artwork.

**Gallery (`npm run dev`).** A plain HTML and CSS page, built with the same modern CSS the
labs teach:
- An index of labs, each with a status chip.
- A **compare view** per lab, showing your live `art.html` (in an iframe) and the target PNG with
  three modes: **slider** (drag to reveal), **onion-skin** (opacity control), and
  **difference** (`mix-blend-mode: difference`, so matching pixels turn black).
  A timestamp picker freezes animated pieces at the target's timestamps.
- A link to open `lab.html` and each experiment directly.
Vite live reload updates the compare view as you save `art.css`.

**Experiments.** Given code that demonstrates a surprising behavior (examples:
`:is()` taking its most specific argument while `:where()` adds nothing; a variable without
`@property` jumping instead of interpolating; `fill-mode` snapping back). AJ predicts the
result in `attempts/predictions.md`, then runs `npm run experiment -- 01`. The test always passes
and prints computed findings. The experiment page is also viewable in the gallery.

**Quiz and grading.** Same as the C# playground: `quiz.md`, `rubric.md` with a *Source*
column tracing to `concepts.md` or something AJ built, answers written in `attempts/quiz-N.md`,
graded with `/grade lab N`, confidence asked first, results logged to `attempts/` and `PROGRESS.md`.
Quiz questions include "translate it" items that ask how a technique carries over to production
(the Astro site, component libraries).

## Claude's role (goes into CLAUDE.md, mirroring the sibling repos)
- Tutor and grader. **Never write `lab.css` or `art.css` solutions on `main`**. They live
  on `solutions`, with one-way flow from `main` to `solutions`.
- Hints escalate (nudge, then concept, then pointer to the spot). If AJ asks outright, give the answer.
- Claude writes all infrastructure: gallery, scoring tool, test helpers, lab content, tests,
  given markup, experiments, targets.
- Assess only what's been covered.

## Build order (Claude's call)
1. Infrastructure (repo, tooling, gallery, scoring tool, test helpers, `/grade`, CLAUDE.md, README) plus **Lab 1 complete** with its solution and target on `solutions`.
2. Then one lab at a time, in order, each finished (content, tests, experiment, target, quiz, rubric, solution) before the next. That way Lab 1 can shake out the harness before six more labs depend on it.

## Left to the builder
Exact milestone splits inside each lab, test assertions, the art designs and their sizes,
the gallery's visual design (it should look deliberate, not templated), and the experiment
choices, all within the constraints above.
