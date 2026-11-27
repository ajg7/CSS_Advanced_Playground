# Lab 1 Quiz: Custom Properties and the Cascade

Take this after all four milestones and the experiment. Every question is drawn from
`concepts.md` and what you built or ran in this lab.

Answer in `attempts/quiz-1.md` without looking at the rubric. Write the way you'd say it in
an interview: short, concrete, with the cost named. Then run `/grade lab 1`.

1. **Inheritance and substitution.** Given this, what padding does the button get, and why?
   How would you change it so the button gets `12px`?
   ```css
   .toolbar { --gap: 4px; --pad: var(--gap); }
   .toolbar button { --gap: 12px; padding: var(--pad); }
   ```

2. **Fallbacks vs invalid values.** A card sets `--accent: 12px` and has
   `color: blue; color: var(--accent, red);`. What color does its text end up, and why is
   it neither `red` nor `blue`? What would registering `--accent` as a `<color>` with
   `@property` change?

3. **`@property`.** In M1.3 you transitioned `--lift` instead of `transform`. Why can't an
   unregistered custom property transition smoothly? Why did you register `--lift` with
   `inherits: false`? Name two reasons.

4. **Layers vs specificity.** A library you can't edit styles `#app .btn { color: black; }`
   and you write `.btn { color: white; }`. Without `!important` and without adding IDs, make
   yours win. Then name two ways it can still go wrong.

5. **The experiment.** Walk through headings A and B from Experiment 1. Why did A take the
   `:is()` rule's color even though nothing on the page has `id="hero"`? Why did B take the
   plain `h2` rule's color even though the `:where()` rule names an ID?

6. **Translate it.** You're building a component library that other teams drop into their
   apps (the Astro site among them). Callers must be able to restyle a `.badge` with a
   plain class or a custom property, never `!important`, and it must support light and dark
   themes. Sketch the CSS: how the component exposes its styling API, where its own rules
   live so callers win, and how a theme switch works.
