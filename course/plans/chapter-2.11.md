# Chapter 2.11 Plan — Accessibility, Styling & Design Systems

Status: approved (automatic, 2026-11-25)

Written 2026-11-25. Binding for sections 2.11.1-2.11.14. Last chapter of Part 02. Follows
course/plans/part-02.md (term ownership section 3: accessible name, ARIA roles, semantic
HTML, focus management, keyboard navigation, CSS Modules, design tokens, design system;
allowed-before-taught section 4; toolchain section 5; lab arc section 6 row 2.11; budget
section 7) and course/decisions.md (default anatomy mapping; fully automatic mode,
2026-11-18; "Examples must not import acme-orders code" and "Planning rules from the
Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings from Chapter 2.4",
2026-11-19; solutions in examples/2.11/solutions/; compiler errors from
examples/2.11/broken/; happy-dom registered before react-dom is loaded; the test DOM
returns an empty module for `.css` imports, Chapter 2.7 review; web tsconfig has
`"vite/client"` types). Lab additions beyond the Part plan's file list are in section 3
and logged in course/decisions.md; they are additive and do not change the lab arc. One
lab change touches the 2.7 CSS decision (the CSS hook moves to `--import`, section 3);
it extends that decision, it does not reverse it.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.11/, are .tsx (or .ts/.mts when
they contain no JSX), and run from the repository root. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding)

- examples/2.11/dom.ts: a copy of examples/2.10/dom.ts (happy-dom with
  `url: "https://acme.test/"`, `IS_REACT_ACT_ENVIRONMENT`, `type`, `sleep`, `cleanup`;
  header comment says Chapter 2.11). Every client-rendering example imports it first.
- examples/2.11/a11y.ts (created in 2.11.2, extended in 2.11.3): the chapter's
  accessibility query helpers, built on dom-accessibility-api 0.7.1 (install plan below):
  - `roleOf(el)` = `getRole(el)`; `nameOf(el)` = `computeAccessibleName(el)`;
    `descriptionOf(el)` = `computeAccessibleDescription(el)`;
  - `isExposed(el)` = `!isInaccessible(el) && el.closest("[inert]") === null` (probe:
    the library ignores `inert`, so the helper adds the check; happy-dom does block
    focus inside `inert`);
  - `queryAllByRole(root, role, { name? })` walks `root.querySelectorAll("*")` and keeps
    exposed elements whose role matches and, if given, whose name equals `name` (string)
    or matches it (RegExp);
  - `getByRole(root, role, { name? })` returns the single match or throws an Error that
    lists every exposed `role "name"` pair under `root` (so a failing test shows what a
    screen reader would find);
  - `accessibilityTree(root)` (2.11.2): prints one line per exposed element with a role,
    indented by depth, `role "name"` plus `(description)` when present. This is the
    chapter's stand-in for the browser's accessibility tree; the text says it is a
    simplified view computed by the library, not the browser's tree.
  Why this approach (state once, in 2.11.2): Testing Library (`getByRole`) is Chapter
  10.5's; it is built on the same library (@testing-library/dom 10.4.2 depends on
  dom-accessibility-api ^0.5.9 and aria-query, npm 2026-11-25), so the helper teaches the
  idea without the framework, and 10.5 replaces it. happy-dom 21.0.4 has no built-in role
  or accessible-name API (searched its lib, 2026-11-25).
- examples/2.11/css-modules-hook.mts (created in 2.11.6): a Node `registerHooks` load
  hook. For a URL ending in `.module.css` it reads the file and returns
  `export default { ...each class name in the file mapped to itself }` (class names found
  with a documented regex for `.name` selectors; the text says it is a test stand-in,
  not a CSS parser). For any other `.css` URL it returns an empty module (the Chapter 2.7
  rule). It MUST be registered with `--import` before the module graph loads:
  `node --import tsx --import ./examples/2.11/css-modules-hook.mts examples/2.11/x.tsx`.
  Probe (section 6): an empty module makes `import styles from "./x.module.css"` fail
  with `SyntaxError: The requested module './x.module.css' does not provide an export
  named 'default'`; registering the hook from inside the first imported module is too
  late for static imports (`ERR_UNKNOWN_FILE_EXTENSION`), because ESM loads the whole
  static graph before evaluating any module (the 2.7 lab worked only because its CSS was
  imported by a lazy chunk). Both are shown as real output in 2.11.6 (what-ifs).
- examples/2.11/css-modules.d.ts (2.11.6): `/// <reference types="vite/client" />`, the
  triple-slash alternative the Vite docs name, so `typecheck:examples` knows
  `*.module.css` and `*.css`. It needs vite installed at the root (install plan).
  Without it TypeScript 6.0.3 reports TS2307 for a CSS Module import and TS2882 for a
  side-effect `import "./tokens.css"` (probe); 2.11.6 may show one of these from
  examples/2.11/broken/.
- Only the examples that import CSS need the hook flag; others run with
  `node --import tsx` as before. The text shows the full command every time.
- Keyboard limits of happy-dom (probe, state once in 2.11.4 and rely on it after):
  dispatching `keydown` Enter or Space on a `<button>` does not click it, and `keydown`
  Tab does not move focus (no default actions). So examples test the key handlers the
  code itself writes (arrow keys, Home/End, Escape handled in JS) by dispatching
  `KeyboardEvent`s inside `act`, and test focus with `document.activeElement`. Native
  button activation by keyboard is a browser fact (APG button pattern) and is described,
  not "shown".
- `<dialog>` limits of happy-dom 21.0.4 (probe; state in 2.11.5): `showModal()` and
  `show()` only set the `open` attribute; there is no top layer, no `::backdrop`, no
  inert outside content, no initial focus, no Escape handling and no `requestClose`.
  `close(value)` removes `open`, sets `returnValue` and dispatches `close`
  synchronously; React's `onClose` and `onCancel` props on `<dialog>` receive
  dispatched `close` and `cancel` events. `focus()` works on an element inside a closed
  dialog in happy-dom but NOT in Chrome. So: examples test what the component's own code
  does (calls showModal/close, moves focus to the initial-focus element, restores focus
  on close, calls `onClose`), and browser behaviors (inert page, Escape firing `cancel`
  then `close`, focus restoration by the browser, backdrop) are cited from MDN and the
  APG and checked by the reader in the Vite dev server. The writer may add a
  headless-Chrome probe (as Section 2.10.7 did) but must not paste its output as if it
  were an example run unless the file is saved and the command is reproducible.
- Every quoted tsc error comes from examples/2.11/broken/ (tsconfig.json copied from
  examples/2.10/broken/, comment updated), captured as
  `npx tsc -p examples/2.11/broken | sed -n '/<file-stem>/,$p' | fold -s -w 90`.
- Output pasted only if identical across runs. Vite build output: class names and asset
  hashes were identical across two builds in the probe (same file path); build
  durations vary and are stripped or the text says they vary. `useId` values are opaque
  (react.dev): never print them; print only whether a reference resolves.
- Every quoted runtime warning is real console output of a saved example. Opinions are
  stated as opinions with a reason.
- No memo/useMemo/useCallback is added (Chapter 2.10's rule: the lab's compiler does it).
  New lab components must compile under React Compiler (compiler.test.ts).

Install plan (exact pins, `-E`; show the command and its real output in the section;
npm warnings shown as is or trimmed with `grep -v` and said so):
- Section 2.11.2 (first section that computes roles), repository root:
  `npm install -E -D dom-accessibility-api@0.7.1`.
- Section 2.11.6 (first section that builds CSS Modules), repository root:
  `npm install -E -D vite@8.3.8` (the same version acme-orders uses; for the build
  example and `vite/client` types in examples/2.11/css-modules.d.ts). No plugin needed:
  the CSS Modules example has no JSX.
- Section 2.11.8 (lab), acme-orders/: `npm install -E -D dom-accessibility-api@0.7.1`
  (devDependency: tests only).
Record each in decisions.md and in the versions.md rows (section 5).

Mapping: the default from course/decisions.md (2026-11-17): 2.11.1 combines items 1 and
2; six core sections; then one section each for anatomy items 4-10 (14 sections, as in
Chapters 2.7 and 2.10). Placement: accessibility first (semantics and roles, then names
and error messages, then focus and keyboard, then the dialog that combines all three),
because the design-system primitives must encode those rules; styling next (CSS Modules),
then tokens and the design-system primitives that join both halves; the lab builds the
primitives and refactors the pages.

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.11.1 | Why this matters, objectives and prerequisites | 2.11.01-why-this-matters.md | 1, 2 | 350 |
| 2.11.2 | Semantic HTML, ARIA roles and the accessibility tree | 2.11.02-semantics-and-roles.md | 3 (core) | 500 |
| 2.11.3 | Accessible names, descriptions and error messages | 2.11.03-names-and-errors.md | 3 (core) | 550 |
| 2.11.4 | Focus management and keyboard navigation | 2.11.04-focus-and-keyboard.md | 3 (core) | 500 |
| 2.11.5 | Accessible modal dialogs with `<dialog>` | 2.11.05-dialogs.md | 3 (core) | 500 |
| 2.11.6 | Styling with CSS Modules | 2.11.06-css-modules.md | 3 (core) | 450 |
| 2.11.7 | Design tokens and design-system primitives | 2.11.07-tokens-and-primitives.md | 3 (core) | 500 |
| 2.11.8 | Guided lab: Button, Field and Dialog for Acme Orders | 2.11.08-lab-design-system.md | 4 | 600 |
| 2.11.9 | Common mistakes and debugging clinic | 2.11.09-debugging-clinic.md | 5 | 350 |
| 2.11.10 | Exercises | 2.11.10-exercises.md | 6 | 200 |
| 2.11.11 | Interview questions | 2.11.11-interview.md | 7 | 1,050 |
| 2.11.12 | Self-check quiz | 2.11.12-quiz.md | 8 | 150 |
| 2.11.13 | Summary, cheat sheet and further reading | 2.11.13-summary.md | 9 | 200 |
| 2.11.14 | Answer Key | 2.11.14-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.10 reviews, binding here:

- Every core section (2.11.2-2.11.7) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, a real-app
  diagnosis (what you would see in the browser's accessibility inspector or with a
  screen reader, only as far as an official source states it) and fix. A step that does
  not apply is stated in one sentence. Write them fully the first time.
- Gloss a word at first use if no earlier section defined it: assistive technology
  (screen readers, switch devices, voice control), screen reader, accessibility tree,
  WCAG and success criterion (level A/AA), WAI-ARIA, APG, landmark, live region,
  tab order (tab sequence), focus ring, inert, top layer, backdrop, contrast ratio and
  relative luminance, CSS custom property, cascade/specificity (one sentence each),
  scoped class name.
- At most 25% of a section's lines are bullets or tables. Defined terms are bold at their
  definition. One comparison table is allowed in 2.11.2 (native element vs `div` + ARIA:
  what you get for free) and one in 2.11.6 (global CSS vs CSS Modules vs inline `style`
  vs utility classes vs CSS-in-JS at runtime).
- Behavior claims are backed by runs whose output shows them, or by a cited official
  source in the writer's own words when they cannot be shown headlessly (say so).
- Screen-reader announcements: never quote what a specific screen reader says unless an
  official source (APG, MDN) states it; describe what is exposed (role, name, state,
  description) and say that announcements vary by screen reader and browser.
- WCAG: cite only the success criteria verified in section 6, with number, name and
  level, in the writer's own words (never copy the normative text verbatim beyond a few
  words). WCAG 2.2 is a W3C Recommendation (12 December 2024).
- ARIA's "first rule" (prefer a native element) is stated as the W3C's guidance from
  "Using ARIA" only if the writer fetches https://www.w3.org/TR/using-aria/ on the day;
  otherwise state it as an opinion with a reason, backed by the APG naming rule "prefer
  native techniques" (verified).
- Earlier forward references to honor (they promised Chapter 2.11):
  - Section 2.4.4: "Focus management: Chapter 2.11" -> 2.11.4 (and the cart's
    add-to-cart focus from the 2.4 lab as the realistic example of moving focus after an
    action).
  - Section 2.5.5 and 2.5.9: "Roles and keyboard behavior for tabs and disclosures
    belong to Chapter 2.11" -> 2.11.4 (APG tabs pattern with roving tabindex; the
    disclosure's `aria-expanded` button named).
  - Section 2.5.7: "Chapter 2.11 covers table accessibility" (aria-sort) -> 2.11.2
    (table roles, columnheader, `aria-sort` read with the helper).
  - Section 2.8.4: the checkout button "is a shared design-system component (Chapter
    2.11)" -> 2.11.7 and the lab (SubmitButton renders `Button`).
  - Section 2.8.6: "accessible errors are Chapter 2.11's" -> 2.11.3 and the lab's Field.
  - Sections 2.10.7 and 2.10.11: "Chapter 2.11 covers how assistive technology reads
    `aria-rowcount`/`aria-rowindex`" -> 2.11.2 (one paragraph and a helper run on a
    windowed table: rows outside the window are not in the tree; the table still
    exposes the full count through `aria-rowcount`; announcements vary, say so).

### 2.11.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.11 — Accessibility, Styling & Design Systems`, the
  `::: version` box (section 5), then `## 2.11.1 ...`.
- Scenario: a large wholesale customer's procurement review fails Acme Orders on
  accessibility before signing (a realistic, unnamed customer; no real company named).
  A keyboard-only buyer cannot reach "Add to cart" on a clickable `<div>`; a screen
  reader announces checkout errors nowhere; the "Clear cart?" confirmation is a styled
  `<div>` that traps nobody and loses focus to the page top; focus rings were removed
  globally with `outline: none`; and three teams each restyled buttons with clashing
  global class names (`.button` in two stylesheets, the later one wins). Motivates:
  semantics and roles, names and errors, focus and keyboard, dialogs, scoped styles,
  tokens and a small design system. No code in 2.11.1.
- Objectives (6-7, one line each, bare section numbers): choose semantic elements and
  read roles from the accessibility tree (2.11.2); give every control an accessible name
  and announce form errors (2.11.3); manage focus and keyboard navigation (2.11.4); build
  a modal dialog on `<dialog>` with correct focus (2.11.5); scope styles with CSS
  Modules in Vite and in tests (2.11.6); define design tokens and design-system
  primitives (2.11.7); build and test Acme's Button, Field and Dialog and refactor the
  pages (2.11.8).
- Prerequisites: Sections 2.1.3 (JSX attributes, className), 2.1.7 (Vite), 2.3.5
  (controlled and uncontrolled inputs), 2.4.2-2.4.4 (effects, cleanup, refs, ref as a
  prop, focus() through a ref), 2.5.2 and 2.5.5 (composition, compound components),
  2.7.8 (the lab's CSS import), 2.8.2-2.8.6 (form Actions, useFormStatus, schema
  errors), 2.10.5-2.10.8 (React Compiler in the lab, windowed table). No Part 01
  dependency beyond Chapter 1.8 (ESM loading, for the CSS hook).
- Terms defined: none. Examples: none.

### 2.11.2 Semantic HTML, ARIA roles and the accessibility tree

- Install (first section that computes roles): from the repository root,
  `npm install -E -D dom-accessibility-api@0.7.1`; real output; one sentence on what the
  library is (computes roles, names and descriptions as the W3C algorithms define them,
  "for testing" per its README) and why it is used instead of Testing Library (10.5).
- Motivation: the scenario's clickable `<div>`: it looks like a button, but keyboard
  users cannot reach it and assistive technology does not know it is a button.
- Intuition: the page has two audiences: sighted mouse users read the pixels; assistive
  technology reads a parallel outline of the page (the accessibility tree) built from
  the HTML's meaning, not its looks. CSS changes the first, semantics the second.
- Definitions and internals:
  - **semantic HTML** (defined here): choosing elements for their meaning (`button`,
    `a href`, `nav`, `main`, `h1`-`h6`, `ul`, `table`, `label`, `fieldset`/`legend`) so
    the browser supplies role, keyboard behavior and focusability.
  - accessibility tree (glossed, no row; or a row if the writer prefers, logged): the
    browser's tree of exposed objects, each with role, name, state and description,
    which assistive technology reads. Assistive technology glossed.
  - **ARIA roles** (defined here): WAI-ARIA (glossed) attributes tell assistive
    technology what an element is (`role`) and its state (`aria-expanded`,
    `aria-pressed`, `aria-sort`, `aria-disabled`); every native element has an implicit
    role (button -> button, a with href -> link, input type=search -> searchbox,
    section with a name -> region, aside -> complementary, header (top level) -> banner,
    main -> main, nav -> navigation, table/tr/th/td -> table/row/columnheader/cell,
    fieldset -> group, p role=alert -> alert; all verified with getRole in the probe,
    section 6). ARIA changes only what is exposed: it adds no keyboard behavior, focus
    or click handling. Landmarks glossed (banner, main, navigation, region,
    complementary).
  - Prefer native elements (APG "prefer native techniques"; "first rule of ARIA" only
    per the fetching rule above); a `div role="button"` must add `tabIndex={0}` and key
    handlers for Enter and Space to match a native button (APG button pattern).
- Smallest example: examples/2.11/a11y.ts (helpers) plus examples/2.11/roles-basics.tsx:
  renders a native `<button>`, a `<div onClick>`, and a `<div role="button">`; prints
  role, name and `tabIndex` of each (probe: the button is `button "Add Widget to cart"`
  with tabIndex 0; the plain div has no role; the writer prints the real `tabIndex`
  values for the divs, which the probe did not record) and the accessibility tree of a
  tiny page.
- Realistic: examples/2.11/acme-page-tree.tsx: an Acme page skeleton (header with h1 and
  tenant select, nav, main with a product list section and a cart region, an orders
  table with `aria-sort` on the sorted columnheader) printed with
  `accessibilityTree(container)`; then a windowed table (in-file, 1,000 rows, 10
  rendered, `aria-rowcount`/`aria-rowindex`) shows that only rendered rows are in the
  tree while `aria-rowcount` carries the total (the 2.10.7 promise; the text says how
  AT uses it: per MDN, to know the full size and each row's position; announcement
  wording varies).
- What-if variations (real output): (a) `aria-hidden="true"` on a container hides its
  button from the tree (helper shows it missing; probe: `isInaccessible` true); (b)
  `hidden` attribute and `display: none` remove it too (probe: hidden attr -> excluded);
  (c) `role="presentation"` on a `<table>` used for layout removes table semantics
  (writer verifies with getRole before using).
- Comparison (one table): native `<button>` vs `div` + `role="button"` vs bare `div`
  (role, focusable, Enter/Space, disabled, form submit) — facts from the APG button
  pattern and HTML; only what was verified.
- Steps 7-9: mistake: the clickable `<div>` (real output: helper finds no button,
  `tabIndex` -1); real-app diagnosis: browser DevTools accessibility pane (Chrome
  "Accessibility" pane, Firefox Accessibility Inspector: named only if the writer
  verifies on an official page that day; otherwise "the browser's accessibility
  inspector") and pressing Tab; fix: `<button type="button">`. Second (short): ARIA that
  contradicts the element (`<button role="link">`), or redundant `role="button"` on a
  button. Trade-offs: native first; ARIA for widgets HTML lacks (tabs, 2.11.4); custom
  widgets cost keyboard support, testing and maintenance (opinion with reason).
  Performance: none (one sentence). Security: none specific; hiding content with
  `aria-hidden` does not protect it (it is still in the DOM; Chapter 8 for data
  exposure, one sentence). Testing: query by role and name (helper), never by class;
  Testing Library in Chapter 10.5.
- Terms defined: semantic HTML; ARIA roles. (Accessibility tree, landmark, WAI-ARIA,
  assistive technology glossed.)
- Examples: examples/2.11/dom.ts, a11y.ts, roles-basics.tsx, acme-page-tree.tsx,
  aria-hidden.tsx (what-ifs a-c may merge into one file; writer decides).
- Must avoid: names in depth (2.11.3 next; this section prints names but defines the
  term there with a forward reference "Section 2.11.3"), focus management, CSS.

### 2.11.3 Accessible names, descriptions and error messages

- Motivation: 2.11.2's tree showed buttons and inputs; a screen reader user hears
  "edit text" with no name for an unlabeled input, and checkout errors appear only as
  red text near the field (2.8.6's promise).
- Intuition: the accessible name is the label on a light switch; the description is
  the small print under it; an error message is a note taped to the switch that says
  why it did not work, and it must be attached to that switch, not lying on the floor.
- Definitions and internals:
  - **accessible name** (defined here): the short string that identifies a control to
    assistive technology, computed by the W3C "Accessible Name and Description
    Computation" (accname 1.2, a Working Draft dated 2026-11-04 that will supersede the
    1.1 Recommendation; version note). Order (simplified, from section 4.3.2):
    hidden nodes skipped unless referenced; `aria-labelledby` first; embedded control
    values; `aria-label`; host-language label (`<label>`, `alt`, `<caption>`,
    `<legend>`); name from content for roles that allow it (buttons, links, headings,
    cells); `title` (tooltip) last. APG naming rules: prefer visible text and native
    labels; `aria-label` is invisible and easy to miss in translation; `title` and
    `placeholder` are poor fallbacks; names are brief, distinguishing word first, no
    role word.
  - Accessible description (part of the same definition; no separate row unless the
    writer adds one, logged): `aria-describedby` points to help or error text, read
    after name, role and state (APG).
  - Labels in React: `htmlFor` plus `id` (react.dev common components), or a wrapping
    `<label>` (implicit, as 2.8's checkout did); `useId` (react.dev) gives a unique,
    stable id per component instance for `htmlFor`, `aria-describedby`,
    `aria-labelledby`; derive related ids with suffixes; never use it for keys; its
    format is opaque.
  - Accessible error messaging (2.11 owns it): on a failed field, `aria-invalid="true"`
    plus the error text's id in `aria-describedby` (and/or `aria-errormessage`, per MDN
    used with `aria-invalid`; the writer states support caveats only if verified, else
    recommends describedby as the widely used pattern as an opinion with reason); a
    form-level message in a live region (`role="alert"` for errors, `role="status"`
    for confirmations; live region glossed: content whose changes AT announces without
    moving focus). WCAG 3.3.1 Error Identification (A), 3.3.2 Labels or Instructions (A),
    4.1.2 Name, Role, Value (A), 4.1.3 Status Messages (AA). Optionally move focus to the
    first invalid field on submit (forward to 2.11.4).
- Smallest example: examples/2.11/names-basics.tsx: five inputs named five ways
  (`<label htmlFor>`, wrapping label, `aria-label`, `aria-labelledby`, placeholder only)
  and two buttons (text content; icon-only with `aria-label`), printed with role and
  name (probe: placeholder-only input -> name "" in dom-accessibility-api 0.7.1; the
  writer prints and explains: the library does not use placeholder; browsers may, APG
  calls it a poor fallback).
- Realistic: examples/2.11/checkout-errors.tsx: a small checkout-like form (customer,
  e-mail) with a submit handler and a Zod-free in-file validator (no import from 2.8
  folders), a `FieldRow` using `useId` for label and error ids; after submitting
  invalid data prints each field's name, `aria-invalid` and description, and the alert
  text; after fixing, descriptions are empty and the status says "Order placed".
- What-if variations (real output): (a) `aria-label` overrides visible text on a button
  (name differs from what sighted users read; 2.5.3 Label in Name is WCAG A: cite only if
  the writer fetches the SC page that day, else say "a WCAG criterion requires the
  visible label to be part of the name; verify"); (b) a hard-coded `id="email"` in a
  component rendered twice: both labels point at the first input (second field's name
  ""), fixed with `useId`; (c) the error text rendered but not referenced: description
  "" although the text is on screen.
- Steps 7-9: mistake: an error shown by colour only (red border via class, no text) and
  an error `<span>` without an id link; real output: name and description of the field
  unchanged after submit; real-app diagnosis: the accessibility inspector shows no
  description, a screen reader reads only the label; fix: text plus `aria-invalid` plus
  `aria-describedby`. Trade-offs: `aria-describedby` vs `aria-errormessage` (support,
  opinion with reason), inline errors vs a summary at the top (both are allowed; the
  summary links to fields), live-region timing (announce once on submit, not every
  keystroke). Performance: none (one sentence). Security: error messages should not
  echo sensitive values back (e.g., a full card number) and the server validates
  regardless (2.8.6, one sentence). Testing: assert name and description through the
  helper; the same assertions survive a restyle.
- Terms defined: accessible name. (Accessible description, live region glossed;
  accessible error messaging is taught here as a practice, no row.)
- Examples: examples/2.11/names-basics.tsx, checkout-errors.tsx, names-what-ifs.tsx
  (a-c), names-broken-error.tsx (mistake).
- Must avoid: focus management code beyond one sentence; CSS Modules.

### 2.11.4 Focus management and keyboard navigation

- Motivation: the scenario's keyboard-only buyer: focus lost to the top of the page
  after removing a cart line; a tab list operated only by mouse; focus rings removed.
- Intuition: focus is the keyboard user's cursor; tab order is the reading order of
  stops on a bus route; managing focus means never dropping a passenger off nowhere.
- Definitions and internals:
  - **keyboard navigation** (defined here): operating everything with the keyboard:
    Tab and Shift+Tab move between components in DOM order (tab sequence glossed);
    Enter and Space activate buttons (native); arrow keys move within composite widgets
    (APG keyboard interface practice); Escape closes dialogs and popups. WCAG 2.1.1
    Keyboard (A) and 2.1.2 No Keyboard Trap (A). `tabIndex`: 0 adds an element to the
    sequence in DOM order, -1 makes it focusable only from code, positive values are
    strongly discouraged (APG; react.dev common components says avoid values other than
    -1 and 0).
  - **focus management** (defined here): moving focus deliberately when the UI changes
    so the keyboard and screen-reader position stays meaningful: into new content
    (dialog, next step), back to the opener when it closes, to a sensible neighbour when
    the focused element is removed (APG: never lose focus to body), to the first invalid
    field after a failed submit. Through refs and `focus()` (Section 2.4.4; the 2.4 lab
    focused the quantity input after add-to-cart, flushSync first).
  - Focus visibility: the focus ring (glossed); `:focus-visible` matches when the
    browser decides focus should be shown (keyboard yes, mouse click on a button
    generally no, text inputs yes; MDN); remove default outlines only with a
    `:focus-visible` replacement. WCAG 2.4.7 Focus Visible (AA), 2.4.11 Focus Not
    Obscured (Minimum) (AA, new in 2.2), 1.4.11 Non-text Contrast (AA, 3:1 for the
    indicator). happy-dom matched `:focus-visible` for programmatic focus (probe); say
    the heuristic is the browser's and is checked in the dev server.
  - Roving tabindex (APG keyboard practice) for composite widgets, with the APG tabs
    pattern (tablist/tab/tabpanel, `aria-selected`, `aria-controls`,
    `aria-labelledby`; Left/Right wrap; Home/End optional; automatic activation only if
    panels show without delay). Disclosure: `aria-expanded` button (2.5.5's example) named
    in one sentence.
- Smallest example: examples/2.11/focus-after-remove.tsx: a list with Remove buttons; on
  remove, focus moves to the next row's Remove button, or to the list heading
  (`tabIndex={-1}`) when the list empties; prints `document.activeElement`'s role and
  name after each removal (via the helper); what-if (a) without the handler: focus is
  on `body` (real output).
- Realistic: examples/2.11/order-tabs.tsx: Acme order-status tabs (All, Open, Shipped)
  as an APG tabs widget with roving tabindex: arrow keys (dispatched `KeyboardEvent`s
  in `act`; handled by the component's own `onKeyDown`) move focus and selection; prints
  the selected tab, each tab's tabIndex and the panel's name per key press; Home/End.
- What-if variations (real output): (b) a positive `tabIndex={1}` (the writer shows the
  attribute and states the documented effect; happy-dom cannot tab, so no fake output);
  (c) arrow handling on the tab list without moving focus (selection changes, focus
  stays: `activeElement` unchanged).
- Steps 7-9: mistake: focus lost after an element is removed (what-if a) and the global
  `*:focus { outline: none }` (CSS shown; diagnosis in the dev server by tabbing; no
  headless output claimed); fix: move focus deliberately; `:focus-visible` style.
  Real-app diagnosis: tab through the page; watch `document.activeElement` in the
  console. Trade-offs: roving tabindex vs `aria-activedescendant` (APG; listboxes and
  comboboxes), moving focus vs announcing with a live region (moving focus is
  disruptive; do it after user-initiated changes only, opinion with reason). Performance:
  `flushSync` before `focus()` forces a synchronous render (2.4); use it only for focus
  (one sentence). Security: none specific (one sentence). Testing: assert
  `document.activeElement` by role and name; keyboard handlers by dispatched key events;
  real Tab order needs a browser (Playwright, Chapter 10.6, forward reference).
- Terms defined: focus management; keyboard navigation. (Roving tabindex, focus ring,
  tab sequence glossed; roving tabindex may get a row, writer decides, logged.)
- Examples: examples/2.11/focus-after-remove.tsx, order-tabs.tsx, focus-what-ifs.tsx;
  examples/2.11/focus-visible.css (not run; shown as the fix).
- Must avoid: `<dialog>` (next section), CSS Modules.

### 2.11.5 Accessible modal dialogs with `<dialog>`

- Motivation: the scenario's `div` confirmation: background still clickable and
  tabbable, Escape does nothing, focus left behind.
- Intuition: a modal dialog is a phone call that puts the rest of the office on hold:
  everything else is paused until you hang up, and when you do you are back at your
  desk where you were.
- Definitions and internals (MDN `<dialog>`, APG dialog (modal) pattern):
  - `showModal()` puts the dialog in the top layer (glossed) with a `::backdrop` and
    makes the rest of the page inert (glossed: not focusable, not clickable, hidden
    from AT; MDN inert page); `show()` is non-modal; avoid toggling the `open`
    attribute (MDN). Implicit role `dialog`; `showModal()` exposes it as modal
    (`aria-modal` not needed). Name it with `aria-labelledby` pointing at the visible
    title (APG); optional `aria-describedby` only for short unstructured text.
  - Escape on a modal dialog fires `cancel`, then the dialog closes and fires `close`
    (MDN; `close` fires for every way of closing). `close(returnValue)`;
    `<form method="dialog">` closes with the submitter's value. `closedby` and
    `requestClose()` named only in a version note with "check browser support" (MDN
    gives no per-feature support details; the writer checks MDN's compatibility table
    on the day or omits them).
  - Focus (APG): on open, focus moves inside (first focusable by default; a static title
    with `tabIndex={-1}` for long content; the least destructive action for
    irreversible ones); Tab stays inside; on close, focus returns to the opener unless
    it is gone. Browser behavior verified in Chrome 158 headless (section 6): showModal
    focuses the first focusable element or the `autofocus` one, outside elements cannot
    take focus while it is open, and close() returned focus to the previously focused
    element. MDN does not document focus return, so the component restores focus itself
    (portable, and testable in happy-dom).
  - React specifics: `ref` to the `<dialog>`, `showModal()`/`close()` in an effect
    driven by an `open` prop (Section 2.4: effects synchronize with external systems);
    `onClose` prop keeps React state in sync when the browser closes it (Escape);
    React's `autoFocus` does not help: on the client React calls `focus()` at commit and
    does not write the `autofocus` attribute (probe: attribute absent client-side,
    present in renderToString), and in Chrome `focus()` on an element inside a closed
    dialog does nothing (probe), so the component focuses an `initialFocus` ref after
    `showModal()`.
- Smallest example: examples/2.11/dialog-basics.tsx: a `ConfirmDialog({ open, title,
  onClose, children })` with the effect and `onClose`; prints: role and name of the
  dialog after open (`dialog "Clear the cart?"`; probe: name from aria-labelledby only
  when open, "" while closed because the closed dialog is display:none), `open`
  property, active element's name after open (initial focus), and after `close()` the
  opener's name (focus restored by the component). Text states which of these lines a
  browser would also do natively and that happy-dom does not (Toolchain rules).
- Realistic: examples/2.11/clear-cart-dialog.tsx: Acme cart "Clear cart" button opens
  the dialog with "Keep items" (initial focus, least destructive) and "Clear cart";
  confirming empties the in-file cart, the opener unmounts, and focus moves to the cart
  heading (APG exception: opener gone); cancelling returns focus to the opener. The
  `close` event path is triggered with `dialog.close()` to stand in for Escape (text
  says why: happy-dom does not map Escape, probe).
- What-if variations (real output): (a) `autoFocus` on "Keep items" instead of the ref:
  in happy-dom the focus lands at mount (wrong, before opening) — the output shows
  `activeElement` before open; the browser behavior (ignored) is cited from the probe
  facts above; (b) no `onClose` handler: after a native close, React state still says
  open, and the next "open" does nothing (real output: `open` prop true, dialog
  `open` false, a second click shows no change); (c) a `div role="dialog"`: the helper
  sees a dialog, but the background stays focusable (`outside.focus()` succeeds; with
  `inert` on the background it fails, probe), showing what showModal gives for free.
- Steps 7-9: mistake: what-if (b) as the bug ("the dialog opens once"), diagnosis by
  logging the `open` prop vs `dialog.open`, fix: `onClose={() => props.onClose()}`;
  second: focus not restored (opener focus lost to body) when the dialog content
  unmounts the opener and the code does not choose a fallback. Real-app diagnosis: press
  Escape and Tab in the dev server; watch `document.activeElement`. Trade-offs: native
  `<dialog>` vs a portal plus a hand-made focus trap (`createPortal` named only, Section
  reference none; libraries named without versions only if the writer verifies their
  docs, else not named) vs non-modal `show()` and the popover attribute (one sentence,
  MDN). Performance: none specific (one sentence). Security: a confirm dialog is UX, not
  authorization; the server still checks (one sentence). Testing: test the component's
  contract (role, name, initial focus, focus return, `onClose`) headlessly; inertness,
  Escape and backdrop in a browser (Chapter 10.6).
- Terms defined: none of the Part plan's terms are owned here; this section applies
  focus management and accessible names. Glossary rows allowed (writer decides, logs):
  modal dialog, inert.
- Examples: examples/2.11/dialog-basics.tsx, clear-cart-dialog.tsx, dialog-what-ifs.tsx.
- Must avoid: CSS Modules (inline `style` only if any styling is needed; prefer none).

### 2.11.6 Styling with CSS Modules

- Install: from the repository root, `npm install -E -D vite@8.3.8`; real output.
- Motivation: the scenario's two `.button` rules in two global stylesheets: the later
  one wins for every button on the page; renaming a class breaks screens nobody tested.
- Intuition: global class names are first names in a crowded office ("Alex!"); a CSS
  Module gives every class a surname from its file, so two `.button` rules never meet.
- Definitions and internals:
  - **CSS Modules** (defined here): a CSS file named `*.module.css` whose class names
    are local to the file: the bundler rewrites each class to a unique scoped name and
    the import's default export maps local names to scoped names (Vite features page);
    Vite 8.3.8 uses PostCSS (postcss-modules) for it by default (`css.transformer`
    defaults to `"postcss"`; Lightning CSS is experimental and configured with
    `css.lightningcss.cssModules`; config page); `css.modules.localsConvention`
    camelCase enables named imports (named only). Cascade and specificity glossed in
    one sentence each; scoping removes name collisions, not cascade order.
  - Built output (probe, Vite 8.3.8 default): `.button` in Button.module.css became
    `._button_1v8wv_1` and the JS map `{button: "_button_1v8wv_1", "primary-variant":
    "_primary-variant_1v8wv_3"}`; identical across builds at the same path. The writer
    pastes the real build output of the example (class names from its own path) and
    does not explain the name pattern beyond what the output shows (the default
    `generateScopedName` is not documented on the config page; say so).
  - Typing: `vite/client` declares `*.module.css` as `CSSModuleClasses`, `{ readonly
    [key: string]: string }`; with `noUncheckedIndexedAccess` each lookup is `string |
    undefined`, and a misspelled key type-checks (probe: `styles.buton` passed tsc).
    So a typo is caught only by a test or the screen; the identity hook in tests maps an
    unknown key to `undefined` (probe), which a test of the className can catch.
  - In Node tests: the hook (Toolchain rules), why `--import` is required (ESM loads the
    static graph before evaluation; Chapter 1.8 refresher, one sentence).
  - Composition: `className={[styles.button, styles[variant]].join(" ")}` style helper
    vs `composes:` (named only if the writer verifies it in the Vite or postcss-modules
    docs that day; else omit).
- Smallest example: examples/2.11/css-modules/ (a folder: Badge.module.css, main.ts that
  imports it and prints the map, index.html) plus examples/2.11/build-css-modules.mts,
  which calls Vite's `build()` with `root` set to that folder, `logLevel: "silent"` and
  `build.write: false` (writer verifies the API on vite.dev JavaScript API page; if
  `write: false` returns output chunks, print the CSS asset source and the class map
  without writing files; otherwise write to a gitignored or temporary outDir and say
  so). Real output: the scoped CSS and the map.
- Realistic: examples/2.11/StatusBadge.tsx + StatusBadge.module.css + status-badge.tsx
  run under the hook: an order status badge with variants (open, shipped, cancelled)
  printing `className` per variant (`badge open`, ...) and the helper's role/name, so
  the reader sees test-time names vs the build's scoped names.
- What-if variations (real output): (a) the 2.7 empty-module hook on a CSS Module:
  SyntaxError (no default export) (run with a tiny hook file
  examples/2.11/css-empty-hook.mts); (b) registering the hook inside the first imported
  module instead of `--import`: `ERR_UNKNOWN_FILE_EXTENSION`; (c) a misspelled key:
  type-checks, renders without the class (`className` printed as `badge undefined` or
  the helper filters it; the writer shows the real output and the fix: a typed map
  `satisfies Record<Variant, string>` or a test).
- Comparison (one table): global CSS, CSS Modules, inline `style` (react.dev: use
  `style` only for dynamic values), utility-class frameworks (named generically, no
  install), runtime CSS-in-JS (named generically; runtime cost and Server Components
  caveat stated as a forward reference to Part 03 only if verified, else "Part 03
  discusses styling with Server Components").
- Steps 7-9: mistake: what-if (c) plus a global selector leaking from a module
  (`:global(.button)` or an element selector `button {}` inside a module still applies
  page-wide; the writer verifies with the build output that element selectors are not
  scoped before claiming it); diagnosis: inspect the built CSS or the Elements panel's
  class name; fix: class selectors only, `:global` only on purpose. Trade-offs: CSS
  Modules suit component libraries with plain CSS skills; utility classes suit teams
  that want no naming; runtime CSS-in-JS costs JS at render (opinion with reason).
  Performance: Vite extracts module CSS into the stylesheet (lazy chunks get their own
  CSS file, Section 2.7.8's lab showed it); no runtime cost beyond the class map.
  Security: none specific beyond not interpolating user input into style strings (one
  sentence). Testing: class names differ between tests (identity) and builds (scoped):
  tests must query by role and name, not class.
- Terms defined: CSS Modules.
- Examples: examples/2.11/css-modules-hook.mts, css-modules.d.ts, css-empty-hook.mts,
  css-modules/ (folder), build-css-modules.mts, StatusBadge.tsx, StatusBadge.module.css,
  status-badge.tsx, broken/css-no-types.ts (optional TS2307 demo, if the writer can
  isolate it from css-modules.d.ts; broken/ has its own tsconfig without the reference).
- Must avoid: tokens in depth (next section; plain values in this section's CSS).

### 2.11.7 Design tokens and design-system primitives

- Motivation: three teams, three blues, two of them failing contrast; a button
  restyled in one place and not the others; the 2.8.4 SubmitButton promise.
- Intuition: tokens are the paint chart a building uses: rooms pick "Wall White", not a
  hex code, so repainting the building changes one chart; primitives are the standard
  doors and windows every room installs.
- Definitions and internals:
  - **design tokens** (defined here): named design decisions (colour, spacing, radius,
    font size, focus ring) stored once and referenced everywhere; in this course as CSS
    custom properties (glossed) on `:root` in one tokens.css, used with `var(--name)`;
    two layers: raw values (`--blue-700`) and semantic tokens (`--color-action-bg`)
    that components use; a theme (dark mode with `prefers-color-scheme`, or a tenant
    theme) overrides semantic tokens only.
  - Contrast: contrast ratio and relative luminance glossed with the WCAG formula
    (sRGB linearization with 0.04045, coefficients 0.2126/0.7152/0.0722, ratio
    (L1 + 0.05) / (L2 + 0.05), 1:1 to 21:1; WCAG Understanding 1.4.3). WCAG 1.4.3
    Contrast (Minimum) (AA): 4.5:1 for text, 3:1 for large text (18pt or 14pt bold);
    1.4.11 Non-text Contrast (AA): 3:1 for UI component boundaries and focus
    indicators. Do not round (4.499 fails).
  - **design system** (defined here): a shared set of tokens, components (primitives)
    and usage rules that product teams build with, so look and accessibility are
    decided once; primitives own semantics, names, focus and styling, and expose a small
    typed API (variants as unions; native props passed through; `ref` as a prop, Section
    2.4.4; `className` as an escape hatch, opinion on when). At scale (versioning,
    documentation, multiple apps, governance): Chapter 9.10 (forward reference).
  - API design for the three primitives: Button (`variant: "primary" | "secondary" |
    "danger"`, `type` defaults to `"button"` to avoid accidental submits, all
    button props passed through); Field (label, hint, error; renders `<label htmlFor>`,
    the input via a render prop or a child receiving `{ id, "aria-describedby",
    "aria-invalid" }`; writer picks one and explains; compound-component variant named,
    Section 2.5.5); Dialog (as 2.11.5, styled). The lab implements them.
- Smallest example: examples/2.11/contrast.ts (pure `relativeLuminance(hex)` and
  `contrastRatio(a, b)`, no JSX) and examples/2.11/contrast.test.ts (black/white = 21,
  same colour = 1, a known pair checked against the formula, a pair just below 4.5);
  run with `node --import tsx --test`.
- Realistic: examples/2.11/tokens.css (raw and semantic tokens, dark-mode override) and
  examples/2.11/check-tokens.mts: reads tokens.css, extracts `--name: #hex` pairs with a
  regex, checks declared text/background pairs (light and dark) against 4.5:1 and the
  focus ring against 3:1, prints each ratio rounded to two decimals for display (the
  check itself is unrounded) and PASS/FAIL; one deliberately failing pair is fixed in
  the what-if.
- What-if variations (real output): (a) change `--color-muted-text` to a lighter grey:
  FAIL 4.2:1-ish (real number); (b) a component hard-codes a hex value: the token
  check passes but the component is outside the system (shown by a grep in the
  example's output, or stated; writer decides); (c) a Button with `type` omitted inside
  a form submits it (real output: submit handler count 1), with the primitive's default
  `type="button"` it does not.
- Steps 7-9: mistake: what-if (c) or the "Button that is a div" in a design system
  multiplying the 2.11.2 bug across every screen; diagnosis via the helper on a page;
  fix in one place. Trade-offs: building primitives vs adopting a component library
  (headless libraries named generically; no versions unless verified); too many
  variants, prop explosion; tokens in CSS vs in TS (typed, but no runtime theme without
  CSS variables) (opinion with reason). Performance: CSS variables resolve in the
  browser; theme switches restyle without re-rendering React (one sentence, MDN custom
  properties if verified). Security: tenant themes from configuration must be
  validated values, never raw CSS strings from tenants (injection into style; one
  sentence, Chapter 8.3 reference for XSS). Testing: token contrast test, primitive
  tests by role/name, one snapshot is not a substitute.
- Terms defined: design tokens; design system.
- Examples: examples/2.11/contrast.ts, contrast.test.ts, tokens.css, check-tokens.mts,
  button-type.tsx (what-if c).
- Must avoid: the lab's files (described as "the lab builds them").

### 2.11.8 Guided lab: Button, Field and Dialog for Acme Orders

- Steps (details in section 3): (1) install dom-accessibility-api from acme-orders/ (real
  output); (2) web/test/css-modules.mts (the load hook) and scripts `test` and
  `test:compiled` gain `--import ./web/test/css-modules.mts`; web/test/dom.ts loses its
  CSS hook (moved; comment points to css-modules.mts); run `npm test` to show nothing
  changed (count unchanged); (3) web/test/a11y.ts (helpers, copied from
  examples/2.11/a11y.ts, header comment says so); (4) web/src/ui/tokens.css imported
  once by main.tsx, plus web/src/ui/contrast.ts and tokens.test.ts (lab addition);
  (5) Button.tsx + Button.module.css + Button.test.tsx; (6) Field.tsx + Field.module.css
  + Field.test.tsx; (7) Dialog.tsx + Dialog.module.css + Dialog.test.tsx; (8) refactor:
  ProductCard and ProductList use Button; CartLines' Remove uses Button; Cart adds
  "Clear cart" with a confirming Dialog (focus to the cart heading after clearing);
  CheckoutForm uses Field for its three fields and Button in SubmitButton; (9)
  accessibility tests for the pages (roles and names: Cart region, add buttons,
  checkout fields with error descriptions, dialog flow); (10) `npm test`,
  `npm run test:compiled`, `npm run typecheck`, `npm run build:web` (show the CSS asset
  and a scoped class name; sizes) and how to check it in `npm run dev:web` (Tab through
  the page, open and Escape the dialog, see focus rings).
- Security paragraph: the clear-cart confirmation is UX, not authorization; tokens are
  static CSS in the bundle; the new devDependency is exactly pinned and test-only.
- Terms defined: none.
- Must avoid: Testing Library, Playwright (forward references only), new runtime
  dependencies.

### 2.11.9 Common mistakes and debugging clinic

- New material only (core sections own: clickable div, aria-hidden, missing name,
  colour-only error, unlinked error text, hard-coded ids, lost focus on removal,
  outline none, positive tabIndex, autoFocus in a dialog, dialog without onClose,
  empty-module CSS hook, hook registered too late, misspelled module key, form button
  without type, failing contrast). Each with broken code, real output, symptom,
  diagnosis, fix:
  1. A live region mounted together with its message is often not announced (AT watches
     regions that already exist): the writer states this only if verified on MDN's ARIA
     live regions page that day; the example shows the structural fix (region always
     rendered, text changes) with the helper's output; if not verifiable, replace with
     another measured case and log it.
  2. `aria-labelledby` pointing at an id that does not exist after a refactor (name ""),
     found by a test helper that checks every `aria-labelledby`/`aria-describedby`
     reference resolves (`checkIdRefs(root)`; real output lists the broken reference).
  3. Disabled submit button hides the reason: a `disabled` button is removed from the
     tab sequence and gives no feedback (state: `isDisabled` true); fix: keep it enabled
     and validate on submit with errors, or `aria-disabled` plus explanation (APG
     button: aria-disabled when the action is unavailable; opinion with reason).
  4. Debugging method: print the accessibility tree with the helper; check id
     references; tab through in the dev server; the browser's accessibility inspector;
     a screen reader for the final check (named generically; WCAG test with real AT).
- Examples: examples/2.11/clinic-live-region.tsx, clinic-idrefs.tsx,
  clinic-disabled-submit.tsx (writer may rename; logs).
- Terms defined: none.

### 2.11.10 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or output
  in the section); solutions in 2.11.14, files in examples/2.11/solutions/
  (self-contained; client files start with `import "../dom.ts";`; may import
  `../a11y.ts`, `../contrast.ts`; files importing CSS Modules run with the hook flag):
  - Guided 1: fix an icon-only "Delete" button and an unlabeled search input so the
    helper prints `button "Delete order A-1"` and `searchbox "Search orders"`
    (ex-names.tsx).
  - Guided 2: a quantity field with a hint and an error linked by `useId`; print name,
    description before and after an invalid value (ex-quantity-field.tsx).
  - Independent 1: a disclosure ("Show tax breakdown") with `aria-expanded` and
    `aria-controls`, tested by role, name and state (ex-disclosure.tsx +
    ex-disclosure.test.tsx).
  - Independent 2: a token check that fails the build script (`process.exitCode = 1`)
    for any declared pair below its threshold, run on a given tokens file with one bad
    pair (ex-token-gate.mts + ex-tokens.css).
  - Challenge 1: a listbox-style "Sort by" menu or a vertical tab list with Up/Down,
    Home/End and roving tabindex, with tests (ex-vertical-tabs.tsx +
    ex-vertical-tabs.test.tsx).
  - Challenge 2: `checkIdRefs(root)` generalised as `auditAccessibility(root)`: reports
    controls without names, broken id references, positive tabIndex and
    `aria-hidden` containing focusable elements; tests over a page with one of each
    (ex-audit.ts + ex-audit.test.tsx).
- Exercise solution notes for 2.11.14 are recorded in this plan by the 2.11.10 writer
  (each solution probed with a throwaway run).

### 2.11.11 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.11.14.
  Ceiling 1,050 prose words. Questions:
  1. Why prefer a native `<button>` over a `div` with `role="button"`?
  2. How is a control's accessible name computed, and how do you choose a naming
     technique?
  3. How do you make form validation errors accessible?
  4. What does ARIA change, and what does it not change?
  5. Describe focus management for a modal dialog from open to close.
  6. Why build a dialog on `<dialog>` with `showModal()` rather than a `div`?
  7. How do you support keyboard navigation in a composite widget such as tabs?
  8. What problem do CSS Modules solve, and what are their limits?
  9. What are design tokens, and how do they help accessibility and theming?
  10. How do you test accessibility automatically, and what can automation not catch?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.11.14 are recorded in this plan under "Interview follow-up notes".

### 2.11.12 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.11/quiz/ (the helper's role and name for four
  elements named different ways; `document.activeElement` after removing a focused
  item with and without a handler; contrast ratios of two token pairs with PASS/FAIL),
  shown without output; real output and answer notes recorded in this plan under
  "Quiz answer notes".

### 2.11.13 Summary, cheat sheet and further reading

- Summary paragraph of 2.11.2-2.11.8, then a closing paragraph for Part 02 (what the
  reader can now build; Part 03 next) of at most 60 words inside the budget.
- Cheat sheet: one runnable, type-checked file examples/2.11/cheat-sheet.tsx (plus a
  small cheat-sheet.module.css if styling is shown) whose comments state the rules
  (native element first; every control named; errors linked and announced; focus moved
  deliberately and visible; dialog via showModal with initial focus and focus return;
  CSS Modules and the test hook; tokens with contrast checks; primitives own semantics),
  with real output.
- Further reading (fetch each on the day of writing; list only pages that load; at most
  eight bullets): WCAG 2.2; APG patterns (button, dialog-modal, tabs) and the names and
  descriptions practice; accname 1.2; MDN `<dialog>`; MDN `:focus-visible`; react.dev
  `useId`; Vite features (CSS Modules). URLs in section 6.

### 2.11.14 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.11/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| semantic HTML | 2.11.2 |
| ARIA roles | 2.11.2 |
| accessible name | 2.11.3 |
| focus management | 2.11.4 |
| keyboard navigation | 2.11.4 |
| CSS Modules | 2.11.6 |
| design tokens | 2.11.7 |
| design system | 2.11.7 |

Additional glossary rows allowed (writer decides and logs): accessibility tree (2.11.2),
accessible description (2.11.3), live region (2.11.3), roving tabindex (2.11.4), modal
dialog and inert (2.11.5), useId (2.11.3; an API row, as earlier chapters did for hooks).
Glossed inline, no rows: assistive technology, screen reader, WAI-ARIA, APG, WCAG and
success criterion, landmark, tab sequence, focus ring, top layer, backdrop, contrast
ratio, relative luminance, CSS custom property, cascade, specificity, scoped class name.

Cross-referenced, not redefined: JSX attributes and className (2.1.3), Vite (2.1.7),
controlled/uncontrolled inputs (2.3.5), effects and cleanup (2.4.2, 2.4.3), refs, ref as
a prop, focus() through a ref, flushSync for focus (2.4.4 and the 2.4 lab), composition
and compound components (2.5.2, 2.5.5), the OrderTable's aria-sort (2.5.7), lazy CSS
chunk (2.7.6, 2.7.8), form Actions, useFormStatus, schema errors (2.8.2, 2.8.4, 2.8.6),
React Compiler in the lab (2.10.5, 2.10.8), virtualization and aria-rowcount (2.10.7).
Other Parts, chapter level: 1.8 (ESM loading order), 3.x (styling with Server
Components, only if stated), 8.3 (XSS), 9.10 (design systems at scale), 10.5 (Testing
Library), 10.6 (Playwright).

Not used or named at all: Testing Library code, Playwright code, axe or other audit
tools in code (may be named in one sentence in 2.11.9 or the interview without
versions, only if the writer verifies the official page), Tailwind or CSS-in-JS library
code, Sass.

## 3. Lab

Matches part-02.md section 6, row 2.11 (creates web/src/ui/{Button,Field,Dialog}.tsx,
web/src/ui/tokens.css, *.module.css + tests; changes catalog, cart and checkout
components; needs all earlier chapters). Needs from earlier chapters: ProductCard.tsx
and ProductList.tsx (2.1, 2.6), CartLines.tsx (2.2, 2.9), Cart.tsx (2.3, 2.4 focus after
add with flushSync, 2.9 store), CheckoutForm.tsx (2.8; compiler skip documented in
2.10.8), main.tsx (2.6), web/test/dom.ts (CSS hook from the 2.7 review), render.tsx
(`render`, `click`, `type`), the store's `cleared` action, compiler.test.ts and
react-compiler.mts (2.10.8).

Install plan: from acme-orders/, `npm install -E -D dom-accessibility-api@0.7.1`
(Section 2.11.8; tests only). Nothing else: vite, React, Zod are already present.

Creates in acme-orders/web/:
- test/css-modules.mts (lab addition): the load hook of examples/2.11/css-modules-hook.mts
  (copied, header comment says so).
- test/a11y.ts (lab addition): the helpers of examples/2.11/a11y.ts (copied), including
  `checkIdRefs` if 2.11.9 adds it to the examples version.
- src/ui/tokens.css: raw and semantic tokens (colours, spacing, radius, font sizes,
  focus ring), light values plus a `prefers-color-scheme: dark` override of semantic
  tokens; imported once in main.tsx (`import "./ui/tokens.css";`).
- src/ui/contrast.ts and src/ui/tokens.test.ts (lab additions): the contrast function
  (same contract as examples/2.11/contrast.ts, written for the lab) and a test that
  reads tokens.css with `node:fs` and checks the declared semantic pairs (text on
  surface 4.5:1, action text on action background 4.5:1, focus ring and input border on
  surface 3:1) for light and dark.
- src/ui/Button.tsx + Button.module.css + Button.test.tsx: `Button({ variant =
  "secondary", type = "button", className, ...props }: ComponentProps<"button"> & {
  variant?: ButtonVariant })`, `ref` passed through (ref as a prop); class list from the
  module (`button`, the variant); `:focus-visible` ring from tokens; `[disabled]` style.
  Tests: role button and name from children; `type` defaults to "button" (does not
  submit a form); `type="submit"` submits; variant class from the module map; ref
  reaches the DOM node; disabled exposed (`isDisabled`).
- src/ui/Field.tsx + Field.module.css + Field.test.tsx: `Field({ label, hint?, error?,
  children })` where children is a function receiving the control's props `{ id,
  "aria-describedby", "aria-invalid" }` (render prop, Section 2.5.6), ids from `useId`;
  renders `<label htmlFor>`, hint `<p id>`, error `<p id>` (text, plus an icon-free
  visual style; never colour only). Tests: textbox named by the label; description is
  hint, then hint + error; `aria-invalid` only with an error; two Fields on one page get
  distinct ids (references resolve).
- src/ui/Dialog.tsx + Dialog.module.css + Dialog.test.tsx: `Dialog({ open, title,
  onClose, initialFocusRef?, children })` on `<dialog>` with `aria-labelledby` (useId),
  `showModal()`/`close()` in an effect, `onClose` from the native `close` event,
  initial focus (ref, else the first focusable element's default in the browser; in
  tests the ref path), focus return to the element focused before opening if it is
  still connected (else leaves it to the caller; Cart handles it). `::backdrop` styled
  from tokens. Tests: closed -> not exposed; open -> `dialog "<title>"` exposed, `open`
  true, initial focus on the ref; `dialog.close()` (standing in for Escape) -> `onClose`
  once, focus back on the opener; closing via the `open` prop returns focus too.

Changes in acme-orders/ (existing tests keep their assertions unless listed):
- package.json scripts: `test` = `tsx --tsconfig web/tsconfig.json --import
  ./web/test/css-modules.mts --test "{src,web}/**/*.test.*"`; `test:compiled` the same
  plus `--import ./web/test/react-compiler.mts` (writer verifies the order works; the
  hooks handle disjoint extensions); devDependencies per the install plan.
- web/test/dom.ts: CSS hook removed (moved to css-modules.mts, registered by the
  scripts); comment updated. OrderDetails' lazy `order-details.css` keeps loading as an
  empty module through the new hook.
- web/src/main.tsx: imports ui/tokens.css.
- web/src/catalog/ProductCard.tsx: "Add ... to cart" is a `Button variant="primary"`;
  ProductList.tsx: Retry is a `Button`. Names unchanged (Cart.test and App.test find
  them by name).
- web/src/cart/CartLines.tsx: Remove is a `Button variant="secondary"`; names unchanged.
- web/src/cart/Cart.tsx: the cart region gets a visible heading `<h2 tabIndex={-1}>`
  named "Cart" and `aria-labelledby` (name stays "Cart"); a "Clear cart" `Button
  variant="danger"` shown when lines exist opens `Dialog` titled "Clear the cart?" with
  "Keep items" (initial focus) and "Clear cart"; confirming dispatches `cleared` and
  focuses the heading (opener unmounted); new Cart tests for the dialog flow by role and
  name. The heading change must keep existing Cart tests passing (they find buttons by
  name).
- web/src/checkout/CheckoutForm.tsx: each field rendered with `Field` (label, error from
  `fieldErrors`), inputs keep `name` and `defaultValue`; SubmitButton renders `<Button
  type="submit" variant="primary" disabled={pending}>` (the 2.8.4 promise); the failure
  `role="alert"` and placed message unchanged (writer may make "Order ... placed." a
  `role="status"` region, logged). CheckoutForm stays compiler-skipped (try/finally,
  2.10.8; compiler.test.ts unchanged).
- web/src/checkout/CheckoutForm.test.tsx: the one assertion that reads `.field-error`
  text switches to the fields' accessible descriptions through the helper (same
  expected messages); logged as the single changed assertion and explained in the lab
  (class selectors are styling details; CSS Modules rename them in builds).
- web/src/perf/compiler.test.ts: unchanged; must still pass (the new ui components must
  compile; probe the Dialog's effect-and-ref pattern before relying on it).

`npm test`, `npm run test:compiled`, `npm run typecheck`, `npm run build:web` and
`npm run build:web:profiling` must pass in acme-orders/. Report the build's CSS asset
(with scoped class names) and sizes.

## 4. Word budget

6,600 prose words (Part plan target 6,500; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; within 10% of 6,500, so not a
deviation). Core sections 2.11.2-2.11.7 total 3,000; interview 1,050 (10 questions,
80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section budgets in section
1; they are ceilings.

## 5. Versions (`::: version` box in 2.11.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15, @happy-dom/global-registrator
21.0.4, Vite 8.3.8, @vitejs/plugin-react 6.3.0, babel-plugin-react-compiler 1.0.0 (the
lab's build), dom-accessibility-api 0.7.1 (new row). Standards (not packages, named in the
box as the documents used): WCAG 2.2 (W3C Recommendation, 12 December 2024), WAI-ARIA
Authoring Practices Guide (APG), Accessible Name and Description Computation 1.2 (W3C
Working Draft, 4 November 2026).

New / updated rows in course/versions.md (added with this plan): dom-accessibility-api
0.7.1 (latest, published 2025-11-27, MIT, no dependencies needed at runtime beyond
itself; exports computeAccessibleName, computeAccessibleDescription, getRole,
isInaccessible, isDisabled; root devDependencies in 2.11.2, acme-orders in 2.11.8); Vite
row note: root devDependencies in 2.11.6.

Version notes inside sections: accname 1.2 is a Working Draft (2.11.3); WCAG 2.2 added
2.4.11 Focus Not Obscured (2.11.4); the relative-luminance threshold changed from 0.03928
to 0.04045 in 2021 with no practical effect (2.11.7, Understanding 1.4.3); Vite's CSS
Modules run through PostCSS by default, Lightning CSS is experimental (2.11.6);
`requestClose()` and `closedby` are recent `<dialog>` additions, check support (2.11.5,
only if kept); React 19.3.1's client renderer does not write `autofocus` (2.11.5).

## 6. Verification notes

Checked on 2026-11-25 (Node 26.13.1, React 19.3.1, happy-dom 21.0.4, tsx 4.23.15,
dom-accessibility-api 0.7.1, Vite 8.3.8, TypeScript 6.0.3, Chrome 158.0.8127.38
headless). All probes ran in the session scratchpad (a separate npm project with the same
pins), and were deleted afterwards; nothing below is to be quoted as example output.

- npm registry: dom-accessibility-api latest 0.7.1 (2025-11-27; 0.7.0 2024-07-24); exports
  map with types; MIT; repository eps1lon/dom-accessibility-api. Its README documents
  computeAccessibleName/Description; `getRole`, `isInaccessible`, `isDisabled` are
  exported in dist/index.d.ts (not in the README: the text says the role function is
  exported but less documented). Type-checks clean with `skipLibCheck: false`, strict,
  nodenext. aria-query 5.3.2 (not needed). @testing-library/dom 10.4.2 depends on
  dom-accessibility-api ^0.5.9 and aria-query 5.3.0. happy-dom and the registrator
  latest 21.0.4; Vite latest 8.3.8 (8.4.0-beta.2 exists).
- Docs fetched 2026-11-25:
  - APG button pattern https://www.w3.org/WAI/ARIA/apg/patterns/button/: Space and Enter
    activate; role button; name from content, aria-labelledby or aria-label;
    aria-describedby; aria-disabled when the action is unavailable; aria-pressed for
    toggles (label must not change); focus after activation depends on the action.
  - APG dialog (modal) https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/: Tab and
    Shift+Tab cycle inside; Escape closes; initial focus rules (first focusable; static
    element with tabindex -1 for long content; least destructive action; most used
    button for informational); focus returns to the invoker unless it is gone or the
    workflow suggests otherwise; role dialog, aria-modal true, aria-labelledby (or
    aria-label), optional aria-describedby (omit for structured content).
  - APG tabs https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ and keyboard interface
    practice https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/: roles,
    aria-selected, aria-controls, aria-labelledby, arrows wrap, Home/End optional,
    automatic activation only without delay; roving tabindex vs aria-activedescendant;
    Tab between components, arrows inside; only one tab stop per composite; never lose
    focus to body; avoid positive tabindex.
  - APG names and descriptions https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/:
    cardinal rules (prefer visible text, prefer native techniques, avoid browser
    fallback title/placeholder, brief names, translation of aria-label); techniques
    incl. aria-labelledby precedence, label, fieldset/legend, caption; aria-describedby
    read after name, role, state. No APG "form field" pattern exists; this page is the
    form guidance cited. It does not cover aria-errormessage.
  - accname 1.2 https://www.w3.org/TR/accname-1.2/: W3C Working Draft dated 2026-11-04,
    will supersede 1.1; computation order in 4.3.2 as summarized in 2.11.3.
  - MDN `<dialog>` https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog:
    showModal (top layer, backdrop, rest inert) vs show; avoid toggling `open`;
    close(returnValue), form method=dialog; Escape closes modal dialogs, `cancel` fires
    on Escape and requestClose; `close` fires on every close; ::backdrop; autofocus
    guidance (do not put tabindex on dialog); closedby values and defaults; implicit role
    dialog; showModal dialogs exposed with aria-modal true; Baseline widely available
    since March 2022; the page does not describe focus return.
  - MDN inert https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert:
    no click, no focus, not in find-in-page, no selection/editing, hidden from AT; modal
    dialogs escape inertness; use `disabled` for single controls.
  - MDN :focus-visible https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible:
    heuristics (mouse-clicked button usually no, keyboard yes, text input yes); 3:1
    indicator contrast (1.4.11); never remove focus styles without a replacement.
  - MDN aria-errormessage https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-errormessage:
    used with aria-invalid; message element visible only while invalid; often a live
    region; no support statement on the page.
  - react.dev common components https://react.dev/reference/react-dom/components/common:
    aria-* names as in HTML; `role`; htmlFor; `style` only for dynamic styles; tabIndex
    avoid values other than -1 and 0; id with useId. react.dev useId
    https://react.dev/reference/react/useId: for accessibility attributes, suffixes for
    several ids, not for keys or cache keys, opaque format, identifierPrefix. The legacy
    accessibility page (legacy.reactjs.org/docs/accessibility.html) is marked "no
    longer updated": do not cite it in Further reading.
  - Vite features https://vite.dev/guide/features.html (CSS Modules: `.module.css`,
    default import of a class map, localsConvention camelCase named imports; Client
    Types: `vite/client` in `types` or a triple-slash reference; Lightning CSS used for
    minification by default, full processing experimental) and shared options
    https://vite.dev/config/shared-options.html (css.modules passed to postcss-modules;
    css.transformer default "postcss"; css.lightningcss.cssModules under Lightning CSS;
    no documented generateScopedName default).
  - WCAG 2.2 https://www.w3.org/TR/WCAG22/ (Recommendation 2024-12-12) and Understanding
    pages: 1.3.1 Info and Relationships (A); 1.4.3 Contrast (Minimum) (AA; 4.5:1, large
    3:1 at 18pt or 14pt bold, do not round, exceptions incidental and logotypes);
    1.4.11 Non-text Contrast (AA; 3:1); 2.1.1 Keyboard (A); 2.1.2 No Keyboard Trap (A);
    2.4.7 Focus Visible (AA); 2.4.11 Focus Not Obscured (Minimum) (AA, new in 2.2);
    2.4.13 Focus Appearance (AAA); 2.5.8 Target Size (Minimum) (AA, 24 by 24 CSS px,
    exceptions); 3.3.1 Error Identification (A); 3.3.2 Labels or Instructions (A); 4.1.2
    Name, Role, Value (A); 4.1.3 Status Messages (AA). Relative luminance (Understanding
    1.4.3): 0.04045 threshold (0.03928 before May 2021, no practical effect),
    coefficients 0.2126/0.7152/0.0722, ratio (L1 + 0.05) / (L2 + 0.05).
    URLs: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html,
    .../contrast-minimum.html, .../error-identification.html, .../name-role-value.html.
- Throwaway probes:
  - Roles and names (happy-dom + dom-accessibility-api, React render): label htmlFor ->
    textbox "E-mail" with description from aria-describedby; input type=search with
    aria-label -> searchbox; placeholder-only input -> textbox ""; type=number ->
    spinbutton; checkbox named by a following label; select in a wrapping label ->
    combobox "Wrapped"; div onClick -> no role; button with aria-hidden svg + text ->
    button "Add Widget to cart"; aria-label overrides content; p role=alert/status ->
    alert/status; nav, a href -> navigation, link; table with caption -> table "Orders",
    row, columnheader, cell; h2 -> heading; ul/li -> list/listitem; section aria-label ->
    region; aside aria-label -> complementary; main -> main; header -> banner;
    fieldset/legend -> group "View"; form aria-label -> form. `<a>` without href -> no
    role. Disabled button and aria-disabled button -> isDisabled true. `useId` returned
    an opaque string (not to be printed).
  - Hiding: aria-hidden ancestor -> isInaccessible true; `hidden` attribute -> true;
    inert ancestor -> isInaccessible false (library ignores inert) but happy-dom refuses
    focus inside inert (activeElement unchanged).
  - happy-dom 21.0.4 `<dialog>`: source shows showModal/show only set `open`; close()
    sets returnValue and dispatches `close` synchronously; no requestClose/closedBy;
    closed dialog computed display none (isInaccessible true, name ""); open dialog name
    from aria-labelledby and description from aria-describedby; showModal moved no
    focus; outside elements stayed focusable; keydown Escape did nothing; a dispatched
    `cancel` reached React's onCancel; `close()` reached React's onClose; React
    `autoFocus` focused the button at mount although the dialog was closed (happy-dom
    allows focus in a closed dialog).
  - React 19.3.1: client render of `<button autoFocus>` has no `autofocus` attribute;
    renderToString emits `autofocus=""`.
  - Chrome 158 headless (plain HTML + JS, --dump-dom): focus() on a button inside a
    closed dialog left focus on the opener; showModal focused the first focusable; with
    the `autofocus` attribute it focused that element; with no focusable content the
    dialog itself was focused; focusing an outside button while modal left focus inside;
    close() returned focus to the previously focused opener; `close` fired after the
    synchronous code (async); requestClose exists and fired `cancel` then `close`;
    aria-modal attribute not set by showModal (exposed implicitly).
  - happy-dom keyboard: keydown Enter/Space on a button produced no click; keydown Tab
    did not move focus; `:focus-visible` matched after programmatic focus.
  - Vite 8.3.8 build of a tiny app (tokens.css + Button.module.css with `.button`,
    `.button:focus-visible`, `.primary-variant`): CSS `._button_1v8wv_1{...}`,
    `._primary-variant_1v8wv_3`, JS map `{button:"_button_1v8wv_1","primary-variant":
    "_primary-variant_1v8wv_3"}`; :root tokens kept as written; identical CSS (md5)
    across two builds. vite/client: `type CSSModuleClasses = { readonly [key: string]:
    string }` and `declare module '*.module.css'`; with noUncheckedIndexedAccess a
    misspelled key type-checks. Without vite/client, tsc 6.0.3: TS2307 for the module
    import, TS2882 for the side-effect `import "./tokens.css"`.
  - Node CSS hooks: empty-module hook + `import styles from "./x.module.css"` ->
    SyntaxError (no default export); hook registered by the first imported module ->
    ERR_UNKNOWN_FILE_EXTENSION for static CSS imports (both `node --import tsx` and the
    tsx CLI); hook via `--import` -> works, also with `tsx --import <hook> --test`;
    identity-map hook (regex over `.name` selectors) -> `{"button":"button",
    "primary-variant":"primary-variant"}`, unknown key undefined; Proxy variant returns
    any key (rejected: hides typos).

Not verified yet (writers must check before relying on them):
- Whether a live region inserted together with its text is announced (2.11.9 item 1;
  MDN ARIA live regions page on the day; else replace the case).
- W3C "Using ARIA" first rule wording (2.11.2) and WCAG 2.5.3 Label in Name (2.11.3
  what-if a): fetch on the day or phrase as described above.
- Screen-reader support for `aria-errormessage` (2.11.3): no official statement found;
  do not claim either way.
- Vite's JavaScript API `build({ build: { write: false } })` return shape (2.11.6);
  fetch https://vite.dev/guide/api-javascript before writing build-css-modules.mts.
- Whether element selectors inside a `.module.css` stay global in the Vite build
  (2.11.6 mistake): show the real build output or drop the claim.
- `composes:` support in Vite's default CSS Modules (2.11.6): verify or omit.
- Browser accessibility inspector names and locations (Chrome, Firefox) (2.11.2): name
  only from the vendors' official docs on the day.
- `closedby`/`requestClose` browser support beyond Chrome 158 (2.11.5).
- That the Dialog component (effect + ref + onClose) and Field (render prop with useId)
  compile under React Compiler 1.0.0 (lab compiler.test.ts) and that the combined
  `--import` order in `test:compiled` works (2.11.8).
- The lab's real build output (CSS asset name, scoped names, sizes) (2.11.8).
- Further-reading URLs (fetch on the day of writing).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added here
by the 2.11.10, 2.11.11 and 2.11.12 writers.)

### Exercise solution notes (2.11.10)

Each solution was probed on 2026-11-26 with throwaway files under
examples/2.11/solutions/ (deleted afterwards); the 2.11.14 writer recreates and reruns.
No solution imports CSS, so none needs the hook flag.

- Guided 1, ex-names.tsx: `<label>Search orders <input type="search" /></label>` and
  `<button type="button" aria-label="Delete order A-1">` around an `aria-hidden` svg;
  `describe(getByRole(...))` printed `button "Delete order A-1"` and
  `searchbox "Search orders"`.
- Guided 2, ex-quantity-field.tsx: `useId`; label `Quantity`, hint `Up to 99 per
  order.`, error `Enter 1 to 99.` rendered only when invalid; `aria-invalid` and
  `aria-describedby` = hint (plus error when shown); `type(input, "0")` in `act`; probe
  printed `textbox "Quantity" invalid=false (Up to 99 per order.)` then
  `textbox "Quantity" invalid=true (Up to 99 per order. Enter 1 to 99.)`.
- Independent 1, ex-disclosure.tsx + ex-disclosure.test.tsx: button with
  `aria-expanded={open}`, `aria-controls={useId()}`, region `hidden={!open}`; test gets
  the button by role and name, resolves the region through `aria-controls`, asserts
  `false`/not `isExposed` then, after click, `true`/exposed; 1 test passed.
- Independent 2, ex-token-gate.mts + ex-tokens.css: reads `process.argv[2]`, the
  check-tokens.mts regex and `var()` resolver (single `:root`, no dark block), pairs
  text and muted text on surface at 4.5; ex-tokens.css uses `--gray-400` (#9ca3af) as
  muted text; `node examples/2.11/solutions/ex-token-gate.mts
  examples/2.11/solutions/ex-tokens.css` printed
  `FAIL --color-muted-text on --color-surface 2.54:1 < 4.5`, exit code 1 (print
  `all pairs pass` otherwise).
- Challenge 1, ex-vertical-tabs.tsx + ex-vertical-tabs.test.tsx: order-tabs.tsx's
  roving tabindex with ArrowDown/ArrowUp (wrapping), Home, End on a tablist
  (`aria-orientation` not taught; may appear only with a comment); test dispatches
  Down, Down, Down, Up, End, Home and asserts focus sequence Payment, History, Details,
  History, History, Details and exactly one `tabIndex` 0 equal to the active element;
  1 test passed.
- Challenge 2, ex-audit.ts + ex-audit.test.tsx: starts from `checkIdRefs(root)`, then
  per element: exposed control role (button, link, textbox, searchbox, checkbox,
  combobox) with empty name; `tabindex` > 0; `aria-hidden="true"` containing
  `a[href], button, input, select, textarea, [tabindex]` with tabIndex >= 0. Page with
  one of each printed, in this order: `<input> aria-describedby="missing-hint": no
  element with this id`, `<button> button has no accessible name`, `<a> tabindex="3":
  positive tab order`, `<button> focusable inside aria-hidden`; empty after unmount;
  1 test passed. (The button inside aria-hidden is not exposed, so it is not also
  reported as nameless.)

### Interview follow-up notes (2.11.11 writer, 2026-11-26)

Every example cited in 2.11.11 was re-run with Node 26 on 2026-11-26 (all 29 non-lab
runs pasted in 2.11.2-2.11.9, compared line by line); outputs matched the book.
2.11.14 writes each answer in 2-3 sentences; no new example files are needed.

1. HTML's default `type` for a button is `submit` (MDN), so any button inside a form
   submits it: button-type.tsx printed `TeamButton: type=null submits=1` and
   `Button: type=button submits=0`. The Button primitive defaults `type` to "button" so
   every screen inherits the fix (Section 2.11.7).
2. A label's `for` targets the first element with that id, so a component rendered
   twice gives both labels to the first input: names-what-ifs.tsx (b) printed
   `label "Shipping e-mail" controls input 1`. `useId` gives each instance its own id;
   with it, the second label controls input 2 (Section 2.11.3).
3. Assistive technology generally announces changes to a live region that already
   exists; MDN advises creating the region empty first. clinic-live-region.tsx's broken
   version inserted region and text in one commit; the fix renders the `status` region
   always and changes only its text (Section 2.11.9).
4. When users must still reach the control and learn why it is unavailable:
   clinic-disabled-submit.tsx's `aria-disabled` button stayed focusable and was
   described by "Pick a delivery date first.", while `disabled` made it unfocusable.
   ARIA changes no behavior, so the handler must refuse the action; validating on submit
   is often better (Section 2.11.9).
5. Under Strict Mode React runs mount effects, cleanup and effects again in
   development; a cleanup calling `close()` would fire a stray `close`, so `onClose`
   reports a close nobody asked for (Section 2.11.5). The lab's Dialog test showed the
   failure when such a cleanup was added (Section 2.11.8); after an unmount the parent
   places focus.
6. For non-blocking content: `show()` opens a non-modal dialog and the `popover`
   attribute shows content above the page (MDN), leaving the page interactive, with no
   inert background. Use `showModal()` only when the user must answer before continuing
   (Section 2.11.5).
7. `aria-activedescendant` keeps focus on the container and points at the active child
   by id (APG); it suits a combobox, where typing must stay in the input. The cost: you
   draw the active item and scroll it into view yourself, which roving tabindex gets
   from the browser (Section 2.11.4).
8. ES modules load the whole static import graph before any module runs (Chapter 1.8),
   so a hook registered by the first module is too late for static `.css` imports:
   late-hook.tsx printed `TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension
   ".css"`. `--import` registers it before the graph loads (Section 2.11.6).
9. The contrast check reads only tokens, so a hex code in a component is never checked
   and ignores themes: dark mode cannot change it. The grep in Section 2.11.7 found
   three hard-coded backgrounds in StatusBadge.module.css, which predates tokens.
10. Class names are styling details that CSS Modules rename in builds, while the
   accessible description is what assistive technology receives; asserting it tests
   the link users depend on, with the same expected messages (Section 2.11.8, step 9).

### Quiz answer notes (2.11.12 writer, 2026-11-26)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1,
happy-dom 21.0.4 and dom-accessibility-api 0.7.1 (three runs each, identical, nothing
on stderr); the output below is real (2.11.14 re-runs them and pastes it with the
command line). The quiz files import only ../dom.ts, ../a11y.ts and ../contrast.ts; none
imports CSS, so none needs the hook flag.

1. A role changes only the accessibility tree: the `div` is exposed as a button named
   by its content, but it gets no Tab stop, no Enter or Space activation and no
   keyboard click (Section 2.11.2, clickable-div.tsx). You would add `tabIndex={0}` and
   key handlers yourself; use `<button>` instead, which brings all of them.
2. Code: examples/2.11/quiz/q1-names.tsx. Real output:
   ```text
   $ node --import tsx examples/2.11/quiz/q1-names.tsx
   button "Close"
   textbox "Delivery note"
   textbox "Coupon"
   button "Refund"
   ```
   Intended answer: as printed.
   Explanation: `aria-label` beats the button's content, so the visible "Cancel order"
   is not its name (a mismatch to avoid); `aria-labelledby` comes before `aria-label`
   in the computation; the wrapping `<label>` names the input and the placeholder is
   ignored; `role="button"` makes the `div` a button named by its content (accname
   order, Section 2.11.3, names-basics.tsx).
3. The input's `aria-describedby` points at the error element's id (after the hint's),
   and `aria-invalid="true"` marks it while the error shows (Section 2.11.3). `useId`
   gives each component instance its own ids; a fixed id rendered twice makes both
   labels and descriptions point at the first copy (names-what-ifs.tsx (b)).
4. Code: examples/2.11/quiz/q2-dismiss-focus.tsx. Real output:
   ```text
   $ node --import tsx examples/2.11/quiz/q2-dismiss-focus.tsx
   true after "Dismiss Returned": button "Dismiss Unpaid"
   true after "Dismiss Late": heading "Alerts"
   false after "Dismiss Returned": body
   false after "Dismiss Late": body
   ```
   Intended answer: as printed.
   Explanation: with the handler, `flushSync` commits the new list, then focus goes to
   the row before the removed one ("Returned" was index 2, so "Unpaid"); "Late" was
   index 0, with no row before it, so the heading (`tabIndex={-1}`) takes focus.
   Without a handler the focused button is removed and focus falls to `body`
   (Section 2.11.4, focus-after-remove.tsx, what-if (a)). The `key` gives each run a
   fresh list.
5. One: the active tab has `tabIndex` 0, the others -1. Arrow keys (wrapping; Home and
   End optional) move focus: the key handler makes the new tab the stop and calls
   `focus()` on it (APG tabs pattern, Section 2.11.4, order-tabs.tsx). Changing
   selection without `focus()` strands focus (focus-what-ifs.tsx (c)).
6. `showModal()` puts the dialog in the top layer with a `::backdrop`, makes the rest of
   the page inert, and lets Escape fire `cancel` then close it; `show()` is non-modal
   and leaves the page interactive (MDN, Section 2.11.5). On close, focus returns to the
   element that opened it (the browser does this; the APG asks for it), or to a sensible
   place such as a heading if the opener is gone (the lab's Cart, Section 2.11.8).
7. Each class is rewritten to a scoped class name unique to its file, and the import's
   default export maps `styles.button` to it, so the two `.button` rules never meet
   (Section 2.11.6). Scoping does not remove the cascade or specificity, and element
   selectors and `:global(...)` stay unscoped (Legacy.module.css).
8. Code: examples/2.11/quiz/q3-contrast.ts. Real output:
   ```text
   $ node --import tsx examples/2.11/quiz/q3-contrast.ts
   muted text #9ca3af on #ffffff: 2.5:1 FAIL
   focus ring #2563eb on #111827: 3.4:1 PASS
   ```
   Intended answer: as printed.
   Explanation: unrounded ratios 2.5388 and 3.4322. Text needs 4.5:1 (SC 1.4.3, AA), so
   gray-400 on white fails; a focus indicator needs 3:1 (SC 1.4.11, AA), so blue-600 on
   the dark surface passes, though it would fail as text (Section 2.11.7, contrast.ts;
   the same gray-400 pair failed in the 2.11.10 token-gate exercise).
9. Semantic tokens are the layer themes change: the dark block overrides only them, so
   a raw `--gray-600` in a component stays the same in dark mode. check-tokens.mts and
   the lab's tokens.test.ts check semantic pairs, so a raw token bypasses the contrast
   check; and a palette change happens in one place (Section 2.11.7).
