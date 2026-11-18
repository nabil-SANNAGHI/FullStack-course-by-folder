# Chapter 2.1 Plan — React's Mental Model: Components, JSX & Rendering

Status: approved (automatic, 2026-11-18)

Written 2026-11-18. Binding for sections 2.1.1-2.1.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6, budget section 7) with no deviations.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.1/, are .tsx, and run from the
repository root with `node --import tsx examples/2.1/<file>.tsx`. Client rendering uses
react-dom/client inside a happy-dom window (@happy-dom/global-registrator) with `act`;
server rendering uses react-dom/server (renderToString).

Mapping: the default from course/decisions.md (2026-11-17): 2.1.1 combines Why this
matters with Learning objectives and prerequisites; five core sections; then one section
each for anatomy items 4-10. The only adjustment within the default: the term "Vite" is
defined in the lab section (2.1.7), where it is first needed, instead of in a core
section of its own.

| No. | Title | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 2.1.1 | Why this matters, objectives and prerequisites | 2.1.01-why-this-matters.md | 1, 2 | 500 |
| 2.1.2 | Components and React elements | 2.1.02-components-and-elements.md | 3 (core) | 690 |
| 2.1.3 | JSX and the JSX transform | 2.1.03-jsx-and-the-transform.md | 3 (core) | 800 |
| 2.1.4 | Props and the children prop | 2.1.04-props-and-children.md | 3 (core) | 710 |
| 2.1.5 | Rendering: the render phase, the commit phase and the root | 2.1.05-rendering-and-the-root.md | 3 (core) | 840 |
| 2.1.6 | Pure rendering and Strict Mode | 2.1.06-pure-rendering-strict-mode.md | 3 (core) | 660 |
| 2.1.7 | Guided lab: the Acme Orders app shell and product catalog | 2.1.07-lab-app-shell-catalog.md | 4 | 690 |
| 2.1.8 | Common mistakes and debugging clinic | 2.1.08-debugging-clinic.md | 5 | 380 |
| 2.1.9 | Exercises | 2.1.09-exercises.md | 6 | 200 |
| 2.1.10 | Interview questions | 2.1.10-interview.md | 7 | 690 |
| 2.1.11 | Self-check quiz | 2.1.11-quiz.md | 8 | 150 |
| 2.1.12 | Summary, cheat sheet and further reading | 2.1.12-summary.md | 9 | 200 |
| 2.1.13 | Answer Key | 2.1.13-answer-key.md | 10 | 490 |
| | Total | | | 7,000 |

### 2.1.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.1 — React's Mental Model: Components, JSX & Rendering`, the
  `::: version` box (section 5 below), then `## 2.1.1 ...`.
- Scenario: an Acme Orders storefront built by hand with DOM calls (innerHTML strings,
  manual updates) shows a stale cart total and an injected script from a product name;
  the cost of keeping the DOM in sync by hand. Motivates "UI as a function of data".
- Objectives (5-7, measurable). Prerequisites: Chapter 1.1 (closures), Chapter 1.8
  (ESM), Chapter 1.10 (TypeScript basics), chapter-level references only.
- Terms defined: none. Examples: none.

### 2.1.2 Components and React elements

- Concepts: UI as a function of data; a function component returns a description, not
  DOM; a React element is a plain, immutable object ({ type, props, key }); calling
  createElement vs writing a component; component names start with a capital letter.
- Terms defined: component (function component), React element.
- Examples: examples/2.1/element-object.tsx (build an element with createElement and log
  its type and props; Object.isFrozen on element and props), examples/2.1/
  first-component.tsx (Greeting component rendered with renderToString).
- Forward references: reconciliation and "virtual DOM" named only, see Chapter 2.2.

### 2.1.3 JSX and the JSX transform

- Concepts: JSX is syntax that compiles to function calls; the automatic runtime
  (`react/jsx-runtime`, `jsx()`), configured by `"jsx": "react-jsx"` in tsconfig;
  embedding expressions; attributes (className, camelCase); conditional rendering
  (ternary, `&&` and the `0` pitfall); rendering lists with map (key named only: "see
  Chapter 2.2"); JSX escapes text, so a string containing markup renders as text.
- Terms defined: JSX, JSX transform, JSX escaping of text.
- Examples: examples/2.1/jsx-runtime.tsx (same element from JSX and from `jsx()`,
  compared), examples/2.1/jsx-expressions.tsx (conditionals and a mapped list rendered
  with renderToString), examples/2.1/jsx-escaping.tsx (product name containing
  `<script>` rendered as escaped text).
- Cross-reference: XSS itself and dangerouslySetInnerHTML risks, see Chapter 8.3 (one
  sentence only).

### 2.1.4 Props and the children prop

- Concepts: props as the component's single argument object; typing props with a
  TypeScript type; destructuring and defaults; props are read-only (frozen in
  development); the children prop and ReactNode; passing components as children for
  composition (patterns themselves stay in Chapter 2.5).
- Terms defined: props, children prop.
- Examples: examples/2.1/props-children.tsx (Card with title prop and children,
  renderToString), examples/2.1/props-readonly.tsx (attempt to assign to props in
  development, real TypeError printed, caught and logged).
- Must avoid: context (use props), useState.

### 2.1.5 Rendering: the render phase, the commit phase and the root

- Concepts: the three steps trigger, render, commit; the render phase calls components
  and produces elements; the commit phase changes the DOM; createRoot and root.render;
  calling root.render again with new props re-renders and React updates the existing
  DOM node instead of replacing it (shown by node identity); what triggers a render in
  this chapter: only root.render (state triggers, see Chapter 2.3); hydration as a term
  only (hydrateRoot attaches to server HTML; Part 03 and Chapter 3.2 use it).
- Terms defined: rendering; render phase vs commit phase; root (createRoot); hydration
  (term only).
- Examples: examples/2.1/render-commit.tsx (happy-dom + createRoot + act; logs "render"
  in the component, DOM before and after commit, re-render with new props and the same
  DOM node), examples/2.1/server-vs-client.tsx (same component via renderToString and
  via createRoot, output compared, comment markers explained).
- Figure 2.1.1: trigger -> render -> commit (ASCII diagram).
- Forward references: reconciliation (Chapter 2.2), state (Chapter 2.3), effects run
  after commit (Chapter 2.4), concurrent rendering may interrupt render (Chapter 2.7);
  one sentence each.

### 2.1.6 Pure rendering and Strict Mode

- Concepts: a component must be pure: same props give the same output, no mutation of
  values that existed before the render, no side effects during render; why (React may
  render more than once, render may be discarded later in concurrent mode); local
  mutation is fine; StrictMode renders components twice in development to expose
  impurity; Strict Mode does nothing in production builds.
- Terms defined: pure rendering (idempotent components), Strict Mode.
- Examples: examples/2.1/impure-render.tsx (module-level counter incremented in render,
  correct without StrictMode, doubled with StrictMode; real output),
  examples/2.1/pure-render.tsx (fixed version computing from props only).
- Forward reference: Strict Mode also double-runs effects, see Chapter 2.4 (one
  sentence).

### 2.1.7 Guided lab: the Acme Orders app shell and product catalog

- Concepts: Vite as dev server and production build; project layout of acme-orders/web/;
  money formatting from integer minor units with Intl.NumberFormat; ProductCard and
  ProductList composed with props; testing a component with node:test, happy-dom and
  act.
- Terms defined: Vite (dev server, build).
- Files: see section 3 (Lab). Steps end with `npm test` and `npm run typecheck` passing
  in acme-orders/ and `npm run build:web` succeeding (real output pasted). The dev
  server is described, not shown as output (browser-only behavior, Part plan section 5).
- Must avoid: useState (the catalog is static), useEffect, context.

### 2.1.8 Common mistakes and debugging clinic

- Mistakes, each with broken code, symptom, diagnosis and fix: `count && <X />` renders
  `0`; lowercase component name (TypeScript error shown from tsc, explained);
  impure render (shared array pushed during render, duplicated under Strict Mode);
  mutating props; calling a component as a plain function instead of using it as an
  element (named only; identity consequences in Chapter 2.2).
- Examples: examples/2.1/clinic-falsy-zero.tsx, examples/2.1/clinic-impure-list.tsx.
- Terms defined: none.

### 2.1.9 Exercises

- Guided: a Badge component with typed props and children. Independent: an OrderSummary
  that formats money and hides a discount row when the discount is 0 (no `0` leak).
  Challenge: render a component tree twice with renderToString and createRoot and
  write a node:test test proving the output is pure (same input, same HTML).
- Solutions in 2.1.13; solution files examples/2.1/ex-badge.tsx,
  examples/2.1/ex-order-summary.tsx, examples/2.1/ex-pure.test.tsx.

### 2.1.10 Interview questions

- 8-10 questions with model answers and follow-ups, for example: what is a React
  element; what JSX compiles to; render vs commit; why components must be pure; what
  Strict Mode does and does not do; why JSX escaping does not make an app XSS-safe; how
  props differ from state (state answered with a forward reference); what hydration is.
- `::: interview` callouts. No examples.

### 2.1.11 Self-check quiz

- 8-10 questions; no answers in this section.

### 2.1.12 Summary, cheat sheet and further reading

- One-page cheat sheet (JSX rules, props typing, render/commit, purity rules).
- Further reading: react.dev Learn pages (Describing the UI, Writing Markup with JSX,
  Passing Props, Keeping Components Pure, Render and Commit), react.dev Reference pages
  (createElement, createRoot, hydrateRoot, StrictMode), TypeScript JSX handbook page,
  Vite guide. Official sources only.

### 2.1.13 Answer Key

- Quiz answers with explanations, full exercise solutions (code from the ex-* files with
  real output), interview notes.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| component (function component) | 2.1.2 |
| React element | 2.1.2 |
| JSX; JSX transform | 2.1.3 |
| JSX escaping of text | 2.1.3 |
| props; children prop | 2.1.4 |
| rendering; render phase vs commit phase | 2.1.5 |
| root (createRoot); hydration (term only) | 2.1.5 |
| pure rendering (idempotent components) | 2.1.6 |
| Strict Mode | 2.1.6 |
| Vite (dev server, build) | 2.1.7 |

Earlier mentions allowed here (name plus at most one sentence, with forward reference):
reconciliation and virtual DOM (Chapter 2.2), key and Fragment (Chapter 2.2), state and
hook (Chapter 2.3), effect (Chapter 2.4). Not used at all: useState, useEffect, refs,
context, memoization, transitions, Server Components code.

Cross-references to other Parts (chapter level, per part-02.md section 1): Chapter 1.1
(closures, short refresher where used), Chapter 1.8 (ESM, bundling), Chapter 1.10
(TypeScript), Chapter 3.2 (Server Components, hydration in practice), Chapter 8.3 (XSS),
Chapter 10.5 (Testing Library).

## 3. Lab

Matches part-02.md section 6, row 2.1. Needs from earlier: acme-orders/src/health.mts
only (exists).

Creates in acme-orders/:
- web/index.html
- web/vite.config.ts
- web/tsconfig.json
- web/src/main.tsx (createRoot + StrictMode)
- web/src/App.tsx
- web/src/domain/money.ts (format integer minor units; no floating-point arithmetic on
  money)
- web/src/catalog/ProductCard.tsx
- web/src/catalog/ProductList.tsx
- web/test/render.tsx (happy-dom + act helper)
- a test for the catalog (web/src/catalog/ProductList.test.tsx) and for money
  (web/src/domain/money.test.ts), run by node:test with `--import tsx`

Changes acme-orders/package.json: dependencies react 19.3.1, react-dom 19.3.1; dev
dependencies vite 8.3.8, @vitejs/plugin-react 6.3.0, @types/react 19.3.0,
@types/react-dom 19.3.0, tsx 4.23.15, @happy-dom/global-registrator 21.0.4; scripts
dev:web, build:web, test (existing .mts tests plus web tests), typecheck (root and web
configs). Existing health tests must keep passing.

## 4. Word budget

7,000 prose words, the chapter maximum (raised from 6,000 by course/decisions.md,
2026-11-18, Chapter 2.1 review decisions; the Part plan's 6,000 is a target, not a
ceiling). Allowed range: 5,500-7,000. Per-section budgets (revised after the review)
in section 1. The lab tests (ProductList.test.tsx, money.test.ts) are not listed in the
Part plan's lab row but follow its rule that every chapter ends with `npm test` passing;
they add files, not scope.

## 5. Versions (`::: version` box in 2.1.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React / react-dom 19.3.1,
@types/react / @types/react-dom 19.3.0, Vite 8.3.8, @vitejs/plugin-react 6.3.0,
tsx 4.23.15, @happy-dom/global-registrator 21.0.4.

## 6. Verification notes

Checked locally on 2026-11-18 (Node 26.13.1, react 19.3.1 installed at the root):
createElement, isValidElement, StrictMode, act (exported from "react"), jsx from
"react/jsx-runtime", createRoot and hydrateRoot (react-dom/client), renderToString and
renderToStaticMarkup (react-dom/server) all exist. A probe confirmed: element and
element.props are frozen in development; renderToString inserts `<!-- -->` between
adjacent text nodes and escapes `<b>` as `&lt;b&gt;`; StrictMode renders a component
twice under createRoot + act in happy-dom.

Not verified yet (verify in the section that uses it):
- The exact web/ Vite 8 config shape with @vitejs/plugin-react 6.3.0 and `vite build`
  output (2.1.7; check the Vite guide and plugin README).
- How tsc type-checks web/ alongside the existing acme-orders/tsconfig.json (2.1.7;
  decide whether web/tsconfig.json is a separate project run by the typecheck script).
- The exact TypeScript error text for a lowercase component tag (2.1.8; paste real tsc
  output).

## Exercise solution notes

Added 2026-11-18 by Section 2.1.9. Solutions live in examples/2.1/solutions/ (covered by
examples/tsconfig.react.json); run from the repository root.

- Guided (ex-badge.tsx): `Badge({ tone, children })` typed `{ tone: "info" | "warning";
  children: ReactNode }`, returns `<span className={`badge badge-${tone}`}>`; logs
  renderToStaticMarkup of "Low stock" (warning) and "New" (info); run with
  `node --import tsx examples/2.1/solutions/ex-badge.tsx`; the `tone="error"`
  explanation is prose (literal union rejects the string), optionally backed by a real
  tsc error from a file in examples/2.1/broken/.
- Independent (ex-order-summary.tsx): imports formatMoney and type Money from
  ../../../acme-orders/web/src/domain/money.ts (probe 2026-11-18: runs with tsx and
  type-checks); total = subtotal.amountMinor - discount.amountMinor in the same
  currency; discount row rendered with `discount.amountMinor > 0 && (...)`; logs
  markup for discounts 500 and 0; run with `node --import tsx`.
- Challenge (ex-pure.test.tsx): CatalogList of two cards from props only; tests with
  node:test + node:assert/strict + happy-dom GlobalRegistrator + act, as in
  examples/2.1/server-vs-client.tsx: (1) renderToString twice equal, (2) createRoot +
  StrictMode twice equal innerHTML, (3) server HTML with `<!-- -->` removed equals client
  innerHTML (probe 2026-11-18 confirmed for text + formatMoney children), (4) an impure
  variant pushing into a module-level array yields different HTML on the second render
  (assert.notEqual); run with `node --import tsx --test
  examples/2.1/solutions/ex-pure.test.tsx`.

## Interview follow-up notes

Added 2026-11-18 by Section 2.1.10, for the interview notes in 2.1.13. Each note uses
only Chapter 2.1 material.

1. Calling `Cart()` yourself: returns its elements, so React never sees a `Cart`
   component, only what it returned (Sections 2.1.2, 2.1.8); identity consequences in
   Chapter 2.2.
2. `count && <Badge />` prints `0`: `&&` returns its falsy left side, and React renders
   numbers as text; fix with `count > 0` or a ternary returning `null` (2.1.3, 2.1.8).
3. Reading the DOM during render: the previous commit, one update behind
   (render-commit.tsx, 2.1.5).
4. Work that changes the world: event handlers or effects (Chapter 2.4), never render
   (2.1.6).
5. Removing `<StrictMode>`: hides the symptom and keeps the bug; make the component
   pure, keep Strict Mode (2.1.6, 2.1.8).
6. Strings passed through props: escaped like any other text (2.1.4).
7. `Readonly` vs freeze: React freezes props only in development; in production the
   assignment silently succeeds, while `Readonly` fails at compile time (2.1.4).
8. Purity and hydration: the client must produce the same output as the server HTML
   for the nodes to be reused; an impure component can give different output on each
   render (2.1.5, 2.1.6, exercise challenge in 2.1.9).

## Quiz answer notes

Added 2026-11-18 by Section 2.1.11, for the quiz answers in 2.1.13. Code questions were
run from the repository root with Node 26.13.1 and React 19.3.1; the output below is
real (paste it into 2.1.13 with the command line).

1. Code: examples/2.1/quiz/q1-element.tsx. Real output:
   ```text
   $ node --import tsx examples/2.1/quiz/q1-element.tsx
   function { name: 'Ada' }
   ```
   Explanation: JSX creates an element whose `type` is the component function itself;
   React has not called `Greeting`, so there is no `<p>` yet (2.1.2).
2. `jsx("p", { children: "Hi" })` imported from `react/jsx-runtime` (automatic
   transform); attributes and children go into one props object (2.1.3).
3. Code: examples/2.1/quiz/q3-stock.tsx. Real output:
   ```text
   $ node --import tsx examples/2.1/quiz/q3-stock.tsx
   <p>In stock<b>: 3</b></p>
   <p>In stock0</p>
   ```
   Explanation: `0 && ...` evaluates to `0`, and React renders numbers as text; fix
   with `count > 0 &&` or a ternary (2.1.3, 2.1.8).
4. Code: examples/2.1/quiz/q4-escaping.tsx. Real output:
   ```text
   $ node --import tsx examples/2.1/quiz/q4-escaping.tsx
   <h2 title="&lt;i&gt;Mug&lt;/i&gt;">&lt;i&gt;Mug&lt;/i&gt;</h2>
   ```
   Explanation: React escapes strings in both children and attribute values, so the
   markup shows as text and no `<i>` element is created (2.1.3).
5. JSX treats a lowercase tag as a built-in HTML element (the string "productCard"),
   not a reference to the function; tsc reports TS2339 (property does not exist on
   type 'JSX.IntrinsicElements', real error in 2.1.8); rename to `ProductCard`
   (2.1.2, 2.1.8).
6. The commit phase changes the DOM; the render phase only calls components. A
   re-render with new props keeps the same DOM node and updates only what differs
   (render-commit.tsx node identity, 2.1.5).
7. Development: props are frozen, so the assignment throws `TypeError: Cannot assign to
   read only property 'title' ...` (ES modules are strict). Production: no freeze, the
   assignment silently succeeds and the bug ships; typing props as `Readonly<...>`
   catches it at compile time (2.1.4).
8. Strict Mode calls each component twice per render in development to expose
   impurity; the counter is a side effect on a value from outside the render, so it
   runs twice. The fix is a pure component computing from props; Strict Mode does
   nothing in production builds (2.1.6, impure-render.tsx).
9. `hydrateRoot` attaches React to the DOM nodes the server HTML already created and
   reuses them; `createRoot` builds new nodes. Hydration needs the client render to
   match the server output, which purity ensures (2.1.5, 2.1.6).

## Review revision notes

Added 2026-11-18 when applying review decisions 1, 2, 3, 5, 6 and 7. New examples, all
run from the repository root with real output in the book: examples/2.1/element-snapshot.tsx
and element-typeof.tsx (2.1.2: stale element mistake; `$$typeof` and JSON injection),
jsx-key-jsxs.tsx (2.1.3: key as third argument, `jsxs`), props-spread.tsx (2.1.4:
spreading untrusted props), root-twice.tsx (2.1.5: a root per update vs one root),
broken/badge-tone.tsx (2.1.13: real TS2322 for `tone="error"`). tsx is introduced in
2.1.2 before its first use, with the real ERR_UNKNOWN_FILE_EXTENSION from plain `node`.
The interview has 10 questions (new: 9 `$$typeof`, 10 calling `root.render` again);
notes 1-10 are in 2.1.13. "Virtual DOM" and batching stay out of 2.1 (owned by 2.2 and
2.3).
