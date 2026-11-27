# Curriculum

Seven labs and a capstone, from the design spec. The labs skip CSS basics and treat
animation as a refresher that then goes deep. Each lab ends with one match-the-target art
challenge that needs that lab's concepts.

Status: `ready` = built, not attempted · `in progress` · `done` · `planned` = not built yet

| Lab | Topics | Art challenge | Status |
|---|---|---|---|
| 01 Type Themes | custom properties (scope, inheritance, fallbacks, `@property`), cascade layers (`@layer`), `:where()` for zero specificity | Type Badges: four badges from one shared rule, each setting only its color variable | ready |
| 02 Stat Wheel | `calc()`, `clamp()`, `min()`/`max()`, `round()`/`mod()`, `oklch()`, `color-mix()`, relative color syntax, `sin()`/`cos()` | a stat wheel with points placed around a circle using trigonometry and a color ramp in `oklch()` | planned |
| 03 Party Picker | `:has()`, `:is()`, `:where()`, `:not()`, `:nth-child(An+B of S)`, `~` and `+` combinators, `::before`/`::after`, form-state pseudo-classes, no JS | a party-slot panel whose frames and indicators are driven by form state alone | planned |
| 04 One-Div Art | layered gradients (linear, radial, conic, repeating), stacked `box-shadow`, `clip-path`, `mask`, `aspect-ratio`, pseudo-element shapes, `filter` | a Poké Ball drawn from a single div and its pseudo-elements | planned |
| 05 Evolution Card | transitions (per-property, `cubic-bezier()`, `linear()` easing, delays), `@starting-style`, `transition-behavior: allow-discrete`, animating to and from `display: none` | an evolution card that morphs between two forms, compared at several timestamps | planned |
| 06 Sprite Walk | `@keyframes`, the `animation` shorthand, `fill-mode`, `direction`, `steps()` sprite sheets, layering animations, `animation-composition`, `prefers-reduced-motion` | a shape-built Pokémon walk cycle, compared at several timestamps | planned |
| 07 Pokédex Entry | nesting, container queries and units, scroll-driven animations, view transitions, anchor positioning | a Pokédex entry layout compared at two container widths | planned |
| 08 Capstone | everything above | a full animated scene, compared at several timestamps | planned |

Art targets are original shapes inspired by Gen 1, not traced official artwork.
