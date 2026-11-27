# Lab 1 Concepts: Custom Properties and the Cascade

Read each section when its milestone tells you to. Everything the quiz asks is here or in
something you build or run in this lab. Examples use their own names on purpose: they show
the idea, not the lab's answer.

---

## §1 Custom properties are real properties  *(Milestone 1.1)*

`--brand: #F08030;` is a property declaration like `color: red;`. That means everything
you know about properties applies to it:

- **It cascades.** Several rules can set `--brand` on the same element. Specificity, layers
  and order pick the winner, exactly as for `color`. An inline `style="--brand: ..."` beats
  any selector-based rule (for normal declarations), just like an inline `color` would. A
  selector rule marked `!important` still beats a normal inline declaration (§4).
- **It inherits.** Unregistered custom properties always inherit. Set one on a parent and
  every descendant sees it, unless a descendant sets its own.
- **It's scoped by where you set it.** On `:root` it's a global token. On `.panel` it's a
  token for that panel's subtree only. "Scope" in CSS variables is just the DOM tree plus
  inheritance.

```css
:root  { --brand: #6890F0; }
.alert { --brand: #F08030; }
.alert h3, .alert { border-color: var(--brand); }
```
Every `h3` inside `.alert` gets orange; everywhere else gets blue. One rule reads the
variable, and the tree decides the value.

**`var()` is resolved at computed-value time**, on the element where it's used. Until
then, an unregistered custom property's value is just a stream of tokens. The browser
doesn't know or care that `#F08030` is a color. That's why one variable can hold a color,
a length, or half of a `box-shadow`.

```css
.toolbar { --gap: 4px; --pad: var(--gap); }
.toolbar button { --gap: 12px; padding: var(--pad); }
```
**Gotcha:** the button's padding is `4px`, not `12px`. `--pad` was substituted on
`.toolbar`, so what the button inherits is the finished value `4px`, not the recipe
`var(--gap)`. If you want a child to re-resolve, set the `var()` on the child.

**Gotcha:** names are case-sensitive. `--Brand` and `--brand` are different properties, and
a typo is not an error. It's just a variable nobody set (see §2).

Reading it back: `getComputedStyle(el).getPropertyValue('--brand')` gives the token string
for an unregistered property. To see what a property actually *rendered*, read `color` or
`border-top-color`, which come back as `rgb(...)`. That's what the tests check.

## §2 `var()` fallbacks and invalid-at-computed-value-time  *(Milestone 1.2)*

`var(--name, fallback)` uses the fallback **only when `--name` is not set** (more exactly:
when its value is the guaranteed-invalid value, which is what an unset custom property, or
one set to `initial`, holds). Everything after the first comma is the fallback, commas
included, and the fallback can itself contain a `var()`:

```css
.btn {
  background: var(--btn-bg, var(--accent, #A8A878));
  font-family: var(--btn-font, system-ui, sans-serif);
}
```
That's a chain: the button's own override, then the theme accent, then a hard default.

**Invalid at computed-value time (IACVT).** If the variable *is* set but its value makes
no sense for the property using it, the fallback is **not** used:

```css
.tag { --accent: 12px; }
.tag { color: blue; color: var(--accent, red); }
```
The parser can't reject `color: var(...)` up front, because it doesn't know the value yet.
At computed-value time it substitutes `12px`, finds that `12px` isn't a color, and the
declaration becomes **`unset`**: `color` inherits from the parent. Not `red` (the
variable was set, so no fallback) and not `blue` (the earlier declaration already lost
the cascade). For a non-inherited property like `border-top-color`, `unset` means the
initial value, `currentcolor`.

**Gotcha:** an IACVT declaration doesn't "skip" to an earlier rule the way a parse error
does. `color: blue; color: notacolor;` gives blue. `color: blue; color: var(--bad);` does
not.

**Gotcha:** a fallback is a per-use default, not a value of the variable. Writing
`var(--accent, red)` in ten places means ten places to change. If every use should share
one default, give the variable itself a default (`:root { --accent: red; }`) or register
it (§3).

## §3 `@property`: typed custom properties  *(Milestone 1.3)*

`@property` registers a custom property so the browser knows its type:

```css
@property --glow {
  syntax: "<color>";
  inherits: true;
  initial-value: #A8A878;
}
```
- **`syntax`**: the type. Common ones: `"<length>"`, `"<percentage>"`,
  `"<length-percentage>"`, `"<number>"`, `"<integer>"`, `"<angle>"`, `"<time>"`,
  `"<color>"`. Combinators: `"<length>+"` (space list), `"<length>#"` (comma list),
  `"small | large"` (keywords), `"<length> | auto"`. `"*"` accepts any tokens, like an
  unregistered property (though a `"*"` registration can still set `inherits: false`).
- **`inherits`**: required. `false` means descendants **don't** see the parent's value;
  they get `initial-value`.
- **`initial-value`**: required unless syntax is `"*"`. It must be computationally
  independent: `10px` and `#fff` are fine, `2em` and `var(--x)` are not (the whole rule
  is ignored if it isn't).

What registration changes:
1. **Bad values fall back to something sane.** A value that doesn't match the syntax is
   IACVT on the custom property itself, so `--glow` becomes `unset`: the parent's value if
   it inherits, `initial-value` if it doesn't. Either way, everything that reads `--glow`
   gets a real color instead of going IACVT.
2. **The computed value is typed.** `getComputedStyle(el).getPropertyValue('--glow')` gives
   `rgb(168, 168, 120)`, not the string you wrote. `em` in a registered `<length>` resolves
   to `px` where it's declared.
3. **It can animate.** An unregistered property is a token stream, and the browser can't
   interpolate between two token streams, so it flips from one value to the other with no
   in-between (and plain `transition` skips it). A registered `<length>` or `<color>` is a
   number or a color, so it can interpolate smoothly.

```css
@property --tilt { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
.flag { rotate: var(--tilt); transition: --tilt 300ms ease-out; }
.flag:hover { --tilt: 8deg; }
```
The thing transitioning is `--tilt`. `rotate` just reads it every frame. This is how you
animate parts of a value (one stop of a gradient, one angle of a conic) that the property
itself can't animate.

**Gotcha:** `inherits: true` means a bad value falls back to the **parent's** value, which
only equals `initial-value` if no ancestor set the property. If you set `--glow` on `body`,
a bad value on a card gives you body's color.

**Gotcha:** `inherits: false` is also a performance choice. Changing an inherited property
means recomputing its whole subtree each frame; a non-inherited one stops at the element.
Animated "control" variables are usually `inherits: false`.

`CSS.registerProperty({ name, syntax, inherits, initialValue })` does the same from JS.

## §4 The cascade's sort order  *(Milestone 1.4)*

When several declarations set the same property on the same element, the cascade compares
them by these criteria **in order**, and stops at the first one that decides:

1. **Origin and importance.** From weakest to strongest: user-agent normal, user normal,
   author normal, CSS animations, author `!important`, user `!important`, user-agent
   `!important`, CSS transitions. Your stylesheets are "author".
2. **Context.** With Shadow DOM, normal styles from the outer page beat a component's
   internal ones; for `!important`, the inside wins.
3. **Element-attached styles.** A `style="..."` attribute beats any selector-based rule.
4. **Cascade layers** (§5). A declaration in a later layer beats one in an earlier layer.
5. **Specificity.** `(IDs, classes/attributes/pseudo-classes, types/pseudo-elements)`,
   compared left to right. `#dex .card h2` is `(1,1,1)`. `.card h2` is `(0,1,1)`.
6. **Order of appearance.** Later in the source wins.

(`@scope` adds a "scope proximity" step between specificity and order. Lab 7 territory.)

**The point:** layers come **before** specificity. A `.card h2` in a later layer beats
`#dex .card h2` in an earlier one, and specificity is never consulted. That's how you beat
a library's ID selectors without escalating to IDs or `!important` yourself.

**Gotcha:** importance is checked first, so one `!important` anywhere jumps over every
layer, specificity and order comparison below it. That's why the lab bans it: it doesn't
resolve the conflict, it moves it to a level where the rules get stranger (§5).

## §5 `@layer` and `@import ... layer()`  *(Milestone 1.4)*

```css
@layer reset, base, components;

@layer base       { a { color: navy; } }
@layer components { .nav a { color: white; } }
@layer reset      { * { margin: 0; } }
```
- **Order is set by first appearance.** The statement on line 1 fixes the order up front,
  so it no longer matters where each block appears. Without it, the first block to appear
  makes its layer the earliest.
- **Blocks with the same name merge.** You can add to `components` from anywhere.
- **Nesting:** `@layer components { @layer buttons { ... } }` is the layer
  `components.buttons`.
- **`revert-layer`** as a value rolls a property back to what earlier layers gave it.

**Importing a file into a layer:**
```css
@layer reset, vendor, app;
@import url("some-kit.css") layer(vendor);
```
Everything in `some-kit.css` lands in `vendor`, as if you'd wrapped the whole file in
`@layer vendor { }`. `layer` with no name makes an anonymous layer you can't add to later.
A `<link>` tag can't put a stylesheet in a layer, so `@import` is the way.

**Gotcha: `@import` must come first.** It's only valid before every other rule except
`@charset` and `@layer` *statements* (the `@layer a, b;` form, not blocks). Put it after a
style rule or an `@property` and it is **silently ignored**. No error, the file just never
loads. Hence the lab's padding check.

**Gotcha: unlayered beats layered.** Styles not in any layer sit in an implicit layer
*after* all the named ones. So one stray unlayered rule beats your whole layered theme.

**Gotcha: `!important` reverses layer order.** For important declarations, **earlier**
layers win, and every layer beats unlayered:
```
normal:      reset < vendor < app < unlayered
!important:  unlayered < app < vendor < reset
```
This is deliberate: a reset that marks something `!important` is saying "this must hold",
and a later layer shouldn't be able to override it by accident. The consequence: if a
library inside `vendor` uses `!important`, your `!important` in `app` still loses to it.

## §6 `:is()` vs `:where()` specificity  *(Experiment 1, read after running it)*

Both take a selector list and match if any item matches:
```css
:is(header, footer) a:hover { ... }
:where(header, footer) a:hover { ... }
```
Same matches. Different weight:
- **`:is()` takes the specificity of its most specific argument**, regardless of which
  argument actually matched. `:is(#hero, .card) h2` is `(1,0,1)` even on an `h2` inside a `.card`
  with no `#hero` anywhere.
- **`:where()` always adds `(0,0,0)`.** `:where(#hero, .card) h2` is `(0,0,1)`, the same as
  a bare `h2`, so any later `h2` rule beats it.
- `:not()` and `:has()` count like `:is()`: the most specific argument.

Use `:where()` for defaults meant to be overridden: resets, library base styles, a
component's own scoped rules. Use `:is()` when you just want to shorten a selector and
keep normal weight.

**Gotcha:** both take a *forgiving* selector list: an invalid or unsupported item is
dropped and the rest still works. A plain list like `h2, h3:unknown { }` drops the whole
rule.

**Gotcha:** pseudo-elements don't work inside them. `:is(::before)` matches nothing.

## §7 Translate it  *(production)*

**Design tokens and theming (the Astro site).** Tokens are custom properties on `:root`.
A theme is a second set of values for the same names, so components never know which
theme is active:
```css
:root {
  color-scheme: light dark;
  --surface: #fff;
  --text: #1b1b1f;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --surface: #111318; --text: #e6e6ea; }
}
:root[data-theme="dark"] { --surface: #111318; --text: #e6e6ea; }
body { background: var(--surface); color: var(--text); }
```
A theme toggle only flips `data-theme` on `<html>`. Flipping it generates no new CSS and
needs no JS re-render; the browser recalculates styles and repaints, usually without layout. For simple pairs, `light-dark(#fff, #111318)` does the same in one value, keyed
off `color-scheme`. In Astro, `<style define:vars={{ accent }}>` turns frontmatter values
into custom properties on the component, which is the bridge from data to CSS. Register a
token with `@property` when you want to animate it (a theme cross-fade) or need bad values
to fall back safely.

**Components that expose custom properties as their API.** Coming from styled-components,
the habit is to pass props that generate new CSS. The raw-CSS equivalent: the component
reads documented variables with fallbacks, and the caller sets them.
```css
.badge {
  background: var(--badge-bg, var(--accent, #A8A878));
  padding: var(--badge-pad, 0.25em 0.6em);
}
```
```html
<span class="badge" style="--badge-bg: #F08030">Fire</span>
```
The caller can't reach in and break the internals; they can only set the knobs you
published. Custom properties also inherit **through** Shadow DOM boundaries, which is why
web components use them as their main styling API. Write the component's own rules with
`:where()` (or in an early layer) so callers can override them with a plain class.

**Layering third-party CSS.** Pull the library into an early layer and keep your code in
later ones:
```css
@layer reset, vendor, base, components, utilities;
@import url("library.css") layer(vendor);
```
Now no specificity war is possible: your `components` layer beats the library however
heavy its selectors are, and utilities beat components, which is the same shape Tailwind v4
uses internally. Two things to check: the library's own `!important`s now beat yours
(§5), and anything you leave unlayered beats every layer. In Astro, component `<style>`
blocks are scoped by an added attribute selector (Astro's default strategy), which raises
their specificity a little. Layers still beat that, because they're compared first (§4).
