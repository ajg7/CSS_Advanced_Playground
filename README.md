# CSS Advanced Playground

Learn advanced raw CSS by building small, Pokémon-themed pieces of real styling. Each lab
goes deep on one group of concepts and assesses it four ways: behavior tests you make green,
an experiment you predict before running, a match-the-target art challenge, and a graded quiz.
No Tailwind, no preprocessors.

## Requirements
Node 24. Then:
```powershell
npm install
npx playwright install chromium
```

## Labs
| # | Lab | Covers | Status |
|---|---|---|---|
| 1 | Type Themes | custom properties, `@property`, cascade layers, `:is()` vs `:where()` | open |
| 2 | Stat Wheel | `calc()`, `clamp()`, `min()`/`max()`, `round()`/`mod()`, `oklch()`, `color-mix()`, `sin()`/`cos()` | soon |
| 3 | Party Picker | `:has()`, `:is()`, `:where()`, `:not()`, `:nth-child(An+B of S)`, sibling combinators | soon |
| 4 | One-Div Art | gradients, stacked `box-shadow`, `clip-path`, `mask`, `filter` | soon |
| 5 | Evolution Card | transitions, `linear()` easing, `@starting-style`, animating `display` | soon |
| 6 | Sprite Walk | `@keyframes`, `steps()` sprite sheets, `animation-composition`, `prefers-reduced-motion` | soon |
| 7 | Pokédex Entry | nesting, container queries, scroll-driven animations, view transitions, anchor positioning | soon |
| 8 | Capstone | a full animated scene using all of the above | soon |

## Layout
```
labs/NN-<topic>/     README, concepts.md, lab.html + lab.css, art.html + art.css,
                     targets/, experiment/, tests/, quiz.md, rubric.md, attempts/
gallery/             lab index and compare view (npm run dev)
tools/score-art.js   renders art.html and diffs it against the target
docs/curriculum.md   lab map and status
PROGRESS.md          scores and calibration, updated by /grade
```

## Working a lab
1. Start the dev server with `npm run dev`. The gallery opens at `/gallery/`; each lab links
   to its `lab.html`, its experiment and its compare view. Follow the lab's README. You edit
   two files per lab: `lab.css` and `art.css`.
2. Make a milestone green, then the whole lab:
   ```powershell
   npm test -- 01 --grep @m1.1
   npm test -- 01
   ```
3. Predict the experiment in `attempts/predictions.md`, then run it:
   `npm run experiment -- 01`
4. Match the art target. Compare live at `/gallery/compare.html?lab=01` (slider, onion-skin
   and difference modes), then score it: `npm run art -- 01`. Pass is 97%.
5. Answer `quiz.md` in `attempts/quiz-1.md`, then run `/grade lab 1` in Claude Code.

Check the harness itself with `npm run test:tooling`.

Reference solutions live on the `solutions` branch. Look only after you're done.
