# Decisions Log

Append new decisions at the bottom under a dated heading. Never rewrite an old entry;
supersede it with a new one that names the entry it replaces.

## 2026-11-17 — Project setup (decided by the author)

- Numbering: Parts 01-10. Chapters numbered within Parts (1.1, 1.2 ... 10.10).
  Sections use three levels (1.1.3). Figures: "Figure 1.1.3: caption" (chapter 1.1,
  figure 3). Cross-references: "see Section 6.6.2".
- Headings: "# Chapter 1.1 — Title", "## 1.1.3 Section title", "### Subsection".
- Callouts, each marker on its own line, with a space so Pandoc fenced divs parse them:
  "::: tip", "::: warning", "::: version", "::: interview", "::: exercise", closed by
  ":::".
- Diagrams: ASCII only (no box-drawing characters; PDF fonts may lack them) or Mermaid,
  under 90 characters wide, each with a figure caption.
- Each chapter starts with a "::: version" box stating the pinned versions it uses.
- Every code example that produces output must be saved under examples/<chapter>/ or in
  acme-orders/, actually run, and its real output pasted into the book. Never guess
  output.
- Runnable TypeScript examples use the .mts extension and run directly with Node.js type
  stripping. Imports use explicit ".mts" extensions.
- tsconfig: strict, noUncheckedIndexedAccess, noUnusedLocals, erasableSyntaxOnly,
  allowImportingTsExtensions, noEmit, module "nodenext", target "es2024",
  lib ["es2024", "esnext.temporal"], types ["node"].
  erasableSyntaxOnly means: no enums, no namespaces with values, no parameter
  properties; classes declare fields explicitly.
- Tests use the built-in node:test runner until Part 10, which introduces Vitest.
- Money is always integer minor units with explicit, named rounding policies.
- Dates: instants stored in UTC; calendar values as plain dates/times; Temporal for
  logic.
- In code, write emoji and special characters as escape sequences (e.g. "\u{1F44D}").
- Quiz answers live only in the Answer Key (item 10).
- One section per writing session. After each section: update progress.md,
  glossary.md (terms defined in that section), decisions.md (if anything was decided),
  run scripts/check-book.mjs, commit to git.

## 2026-11-17 — Project setup (added during setup; author to review)

These fill gaps the author's decisions left open. Each one is marked so it can be
confirmed or replaced.

- Versions: pinned set recorded in course/versions.md. TypeScript stays on 6.0.3, not
  7.x, because typescript-eslint 8.73.0 declares "typescript <6.1.0" and
  @nestjs/cli 12.0.13 depends on "typescript ~6.0.2". PostgreSQL 18 (19 is still a
  release candidate).
- tsconfig also sets "verbatimModuleSyntax": true. Reason: Node type stripping does not
  remove plain imports of type-only names, so such an import fails at run time; this
  option makes tsc require "import type" and catches the mistake before running.
- Title comments: the first line of every source block names its file, using the
  language's comment syntax: "// file: examples/1.1/closures.mts",
  "-- file: acme-orders/db/001-init.sql", "# file: acme-orders/compose.yaml".
  A fragment that is not a whole file uses "// excerpt: <file> (<what is shown>)".
  A snippet that exists only in the book (rare) uses "// snippet: <description>".
- Output blocks: fence tag "text"; the first line is the command that produced the
  output, prefixed with "$ " (for example "$ node examples/1.1/closures.mts"). This
  line is the block's title.
- Figures: an ASCII diagram uses the fence tag "diagram"; a Mermaid diagram uses
  "mermaid". The line after the closing fence (one blank line allowed) is the caption,
  "Figure 1.1.3: caption". Images use the caption as alt text. check-book.mjs enforces
  this.
- Section files: book/<NN-part-slug>/<chapter>.<section 2 digits>-<slug>.md, for
  example book/01-javascript-typescript/1.1.03-values-primitives-references.md. Plain
  string sorting puts 1.10 before 1.2, so the scripts sort with natural (numeric)
  order. Each file holds exactly one "## X.Y.Z" section; the chapter's first section
  file also holds the "# Chapter X.Y — Title" heading and the "::: version" box.
- Mapping chapter anatomy to sections (default; write-section may adjust per chapter
  and must record it): X.Y.1 = Why this matters + Learning objectives and
  prerequisites; then one section per core concept; then one section each for the
  guided lab, common mistakes and debugging clinic, exercises, interview section,
  self-check quiz, summary/cheat sheet/further reading, and the Answer Key.
- Examples outside acme-orders/ are type-checked with examples/tsconfig.json, which
  extends acme-orders/tsconfig.json so both use one set of compiler options. The
  repository root has a small package.json for TypeScript, @types/node and the book
  scripts.
- build-pdf.sh does not use Pandoc's --number-sections, because headings already carry
  their numbers ("## 1.1.3 ..."); automatic numbering would print them twice.

## 2026-11-18 — Chapter and Part workflows

- New project commands: /write-chapter <X.Y> and /write-part <NN>, alongside
  /write-section and /review-section (all in .claude/skills/). The author asked for
  write-part; write-chapter was created with it because write-part builds on it.
- Supersedes "One section per writing session" (2026-11-17) for these two commands
  only: they write a whole chapter or Part in one session, but each section is written
  by a fresh subagent that follows write-section and reads only the project files, and
  each section still gets its own commit "Section X.Y.Z: title".
- Plans live in course/plans/: part-NN.md and chapter-X.Y.md. Each has a "Status:" line
  (draft, then approved); an approved plan is binding for later steps. Part plans need
  the author's reply "approved". Chapter plans need it too, unless the command was
  started with "approve chapter plans automatically" (write-part records that in
  progress.md so a resumed session keeps it). A chapter plan that deviates from its
  Part plan always stops for the author.
- Chapter statuses in progress.md: not started, planned, in progress, drafted (review
  has open items), complete (chapter review passed).
- Reviews are written to reviews/chapter-X.Y.md and reviews/part-NN.md. Only
  meaning-preserving fixes are applied automatically; everything else is listed under
  "Needs author decision".
- scripts/check-refs.mjs checks that Section, Chapter and Figure references resolve;
  references to sections planned in outline.md but not yet written are reported as
  forward references, not errors.

## 2026-11-18 — Part 02 plan (draft, awaiting approval)

Plan: course/plans/part-02.md. Key decisions:

- Part 02 is written before Part 01. It cites Part 01 at chapter level with a short
  refresher where a concept is load-bearing; section-level links are added in the
  Part 01 review. Part 02 labs do not depend on Part 01 lab code.
- Chapter order unchanged (2.1-2.11). Term ownership table in the plan; notable
  choices: custom hooks owned by 2.4, Strict Mode by 2.1, useSyncExternalStore by 2.9,
  optimistic update (concept) by 2.6 and useOptimistic by 2.8, React Compiler and all
  memoization by 2.10.
- React examples are .tsx and run with `node --import tsx` (tsx 4.23.15), with
  react-dom/server or happy-dom for headless rendering; tests stay on node:test with
  `--import tsx`. Supersedes, for React files only, ".mts run directly with Node type
  stripping" (2026-11-17), because Node.js cannot run .tsx.
- Lab: a Vite + React app in acme-orders/web/, inside the existing acme-orders package;
  its domain helpers live in web/src/domain/. Constraint on the Part 01 plan: no files
  under acme-orders/web/.
- Server state uses an in-process fake API (web/src/api/fake-server.ts) until the real
  API exists (Parts 04-05). Client store: Zustand (Redux Toolkit for comparison).
- Word budget 70,600 prose words for 11 chapters.
- Versions: Part 02 tooling rows added to course/versions.md.

## 2026-11-18 — Part 02 approved; React example tooling

- Part 02 plan approved by the author; all Part 02 chapter plans are approved
  automatically ("I approve all chapters").
- Root devDependencies add react 19.3.1, react-dom 19.3.1, @types/react 19.3.0,
  @types/react-dom 19.3.0, tsx 4.23.15, @happy-dom/global-registrator 21.0.4.
- examples/tsconfig.react.json type-checks examples/2.*; npm run typecheck:examples
  (scripts/typecheck-examples.mjs) runs both configs and skips one with no files.
- A root tsconfig.json exists only so tsx applies "jsx": "react-jsx" to examples/2.*.
  Examples must be run from the repository root.

## 2026-11-18 — Chapter 2.1 plan (approved automatically)

Plan: course/plans/chapter-2.1.md. Sections (book/02-react/): 2.1.1 Why this matters,
objectives and prerequisites; 2.1.2 Components and React elements; 2.1.3 JSX and the
JSX transform; 2.1.4 Props and the children prop; 2.1.5 Rendering: the render phase, the
commit phase and the root; 2.1.6 Pure rendering and Strict Mode; 2.1.7 Guided lab: the
Acme Orders app shell and product catalog; 2.1.8 Common mistakes and debugging clinic;
2.1.9 Exercises; 2.1.10 Interview questions; 2.1.11 Self-check quiz; 2.1.12 Summary,
cheat sheet and further reading; 2.1.13 Answer Key.

- Default anatomy mapping, unchanged. One placement choice within it: the term "Vite"
  is defined in the lab (2.1.7), where it is first needed, not in a core section.
- No deviation from course/plans/part-02.md. The lab adds two test files
  (ProductList.test.tsx, money.test.ts) to satisfy the Part plan's "npm test passes"
  rule.
- Word budget 6,000 prose words across 13 sections.

## 2026-11-18 — Section 2.1.2 examples use createElement only

- JSX is defined in Section 2.1.3, so the 2.1.2 examples build elements with
  createElement (no JSX syntax) to avoid using a term before it is taught.
- first-component.tsx also calls Greeting directly as the "what if" variation.

## 2026-11-18 — Section 2.1.3 example choices

- jsx-runtime.tsx also prints TypeScript's transpileModule output for one JSX line, so
  the compiled `jsx()` call shown in the text is real output, not hand-typed.
- jsx-expressions.tsx and jsx-escaping.tsx use renderToStaticMarkup (no `<!-- -->`
  markers) so output lines stay within 90 characters; the text names it in one sentence.

## 2026-11-18 — Section 2.1.4 example choices

- props-readonly.tsx is also run with `NODE_ENV=production` to show, with real output,
  that React freezes props only in development; the section adds a `::: version` note.
- The TypeScript error for assigning to a `Readonly` prop is quoted in prose from a real
  tsc run on a scratch file (not kept), not from a saved example.
- "Composition" is only named with a forward reference to Chapter 2.5 (its owner).

## 2026-11-18 — Reproducible error output

- Code that intentionally fails to compile lives in examples/X.Y/broken/, excluded
  from npm run typecheck:examples, so every quoted compiler error can be reproduced.
  Section 2.1.4 quotes a tsc error from a deleted scratch file; the Chapter 2.1 review
  must save that file under examples/2.1/broken/ and re-capture the error.

## 2026-11-18 — Section 2.1.5 example choices

- render-commit.tsx logs container.innerHTML from inside the component (marked "demo
  only" in a comment) to show with real output that the DOM still holds the previous
  commit during the render phase. Section 2.1.6 must not contradict this: it is an
  impure read used for teaching, not a pattern.
- server-vs-client.tsx uses renderToString (not renderToStaticMarkup) on purpose, to show
  the `<!-- -->` text separators that hydration relies on; a `::: version` note says
  they are an implementation detail (React 19.3.1).
- No compiler errors are quoted, so nothing was added under examples/2.1/broken/.

## 2026-11-18 — Section 2.1.6 example choices

- "side effect" is defined in 2.1.6 (needed to define pure rendering; not owned by any
  chapter in part-02.md and not yet in the glossary).
- impure-render.tsx runs in both builds: `act` is undefined in the production build of
  react 19.3.1, so its `commit` helper calls the work and waits 50 ms when
  NODE_ENV=production. Real output shows Strict Mode doubling the counter in
  development (screen shows the second call's result, 2 and 4) and no doubling in
  production; the book calls which result is kept an implementation detail.
- No compiler errors are quoted, so nothing was added under examples/2.1/broken/.

## 2026-11-18 — Term owned early: side effect

- Section 2.1.6 defines "side effect" (needed to define pure rendering). Part 01 is
  written later and would naturally own it (Chapter 1.2, functional techniques). The
  Part 01 plan must either treat 2.1.6's definition as a later refresher and move
  ownership to 1.2 (updating the glossary row), or not re-define it.

## 2026-11-18 — Section 2.1.7 lab toolchain

- web/ is a separate TypeScript project: web/tsconfig.json extends acme-orders/tsconfig.json
  and adds jsx "react-jsx", module "esnext", moduleResolution "bundler" and the DOM libs;
  it includes src, test and vite.config.ts. `npm run typecheck` is `tsc && tsc -p web`.
  acme-orders/tsconfig.json is unchanged (src only, no DOM types).
- Tests run with the tsx CLI: `tsx --tsconfig web/tsconfig.json --test
  "{src,web}/**/*.test.*"`. Verified: tsx applies a tsconfig's jsx option only to files
  that config includes, so `node --import tsx --test` from acme-orders/ compiled the web
  tests with the classic transform and they failed (React is not defined). Later chapters
  keep this script; web tests must stay under web/src or web/test.
- Vite runs with the project root as a CLI argument (`vite web`, `vite build web`); the
  config is found in web/vite.config.ts (checked with `--debug`: vite:react-* plugins
  loaded). Output goes to web/dist/ (ignored by the root .gitignore). Config shape:
  `defineConfig({ plugins: [react()] })` with Vite 8.3.8 and @vitejs/plugin-react 6.3.0.
- package.json is shown in the book as real `npm pkg get scripts dependencies
  devDependencies` output, because JSON cannot carry a title comment. web/index.html
  starts with an HTML title comment (`<!-- file: ... -->`) and uses the fence tag `html`
  (not in the style guide's tag list; check-book accepts it). web/tsconfig.json carries a
  `// file:` comment (tsconfig allows comments).
- money.ts formats integer minor units by building an exact decimal string and passing
  it to Intl.NumberFormat.format (ES2023 string input); no floating-point arithmetic.

## 2026-11-18 — Section 2.1.8 broken examples

- Broken React files for Chapter 2.1 are type-checked with their own config,
  examples/2.1/broken/tsconfig.json (extends examples/tsconfig.react.json, includes
  *.tsx, empty exclude), run as `npx tsc -p examples/2.1/broken`. It keeps the examples'
  strict settings, so the book shows the errors readers would see in the project.
- tsc error lines longer than 90 characters are wrapped with `| fold -s -w 90`; the pipe
  appears in the command line and the text says it only wraps lines. Trailing spaces
  left by fold are trimmed.

## 2026-11-18 — Section 2.1.9 exercise solution files

- Exercise solutions for Chapter 2.1 live in examples/2.1/solutions/ (ex-badge.tsx,
  ex-order-summary.tsx, ex-pure.test.tsx), not directly in examples/2.1/ as the chapter
  plan listed, so solutions stay apart from the chapter's teaching examples. File names
  are unchanged. Notes for the Answer Key are in course/plans/chapter-2.1.md under
  "Exercise solution notes".
- 2.1.9 contains no code or output; exercises are specified in prose inside
  `::: exercise` callouts, so no output is typed by hand.

## 2026-11-18 — Section 2.1.10 interview format

- 2.1.10 holds 8 questions, one `::: interview` callout each, with a bold numbered
  question, a model answer and one follow-up question. Follow-up answers are not given
  here (to stay within the 400-word budget); notes for them are recorded in
  course/plans/chapter-2.1.md under "Interview follow-up notes" for the Answer Key
  (2.1.13). No code or output in the section.

## 2026-11-18 — Exercise solutions folder confirmed

- Confirmed by the author: exercise solutions live in examples/X.Y/solutions/ (not in
  examples/X.Y/), for every chapter.

## 2026-11-18 — Section 2.1.11 quiz format

- 2.1.11 holds 9 numbered questions (bold number, short-answer form, no multiple-choice
  options, to stay within the 150-word budget). Code for "what does this print"
  questions lives in examples/2.1/quiz/ and is shown without output; the real output,
  intended answers and one-line explanations are in course/plans/chapter-2.1.md under
  "Quiz answer notes" for the Answer Key (2.1.13).

## 2026-11-18 — Section 2.1.12 summary format

- The cheat sheet is one runnable, type-checked file (examples/2.1/cheat-sheet.tsx)
  whose comments state the chapter's rules, shown with its real output, so the rules
  cost code words, not prose words. Further reading lists only the pages named in the
  chapter plan, each fetched on 2026-11-18; the React reference pages share one bullet.

## 2026-11-18 — Section 2.1.13 answer key

- Exercise solutions live in examples/2.1/solutions/ (as planned in 2.1.9). The
  OrderSummary solution renders the discount row as a single `<p>` instead of a
  `dt`/`dd` pair, to avoid a Fragment (taught in Chapter 2.2). The `tone="error"`
  compile error is explained in prose only (no broken file), so the 2.1.8 tsc output for
  examples/2.1/broken/ stays unchanged. The challenge test prints the impure renders
  with `t.diagnostic` so they appear at a fixed place in the test report.

## 2026-11-18 — Chapter 2.1 review

- The Readonly-prop error in 2.1.4 is now reproducible:
  examples/2.1/broken/props-readonly-assign.tsx, shown with real output (TS2540; the
  wording matched the earlier quote).
- With several files in examples/2.1/broken/, each quoted error is captured as
  `npx tsc -p examples/2.1/broken | grep <file-stem> | fold -s -w 90`, so adding a broken
  file never changes another section's output. 2.1.8 updated accordingly.
- Review findings: reviews/chapter-2.1.md; chapter stays "drafted" until the
  "Needs author decision" items are resolved.

## 2026-11-18 — Fully automatic mode for Part 02; Chapter 2.1 review decisions

- The author asked for Part 02 to run without approval stops ("continue without my
  approval ... do it automatically"). Review items listed under "Needs author decision"
  are decided by Claude, applied, and logged here; the author reviews this log later.
  Failing checks and unverifiable outputs are still fixed (or the content removed)
  before moving on, never skipped.
- Budgets: a chapter may use the full 5,500-7,000 range; the Part plan's per-chapter
  numbers are targets, not ceilings. Chapter plans from 2.2 on must give the interview
  section at least 900 words (10-12 questions with senior-depth answers), the Answer
  Key at least 700, and core sections enough room that steps 7-9 (mistakes, trade-offs,
  performance/security/testing) are more than one paragraph; a step that does not
  apply is stated in one sentence.
- Chapter 2.1 review (reviews/chapter-2.1.md), decisions:
  1. Deepen core sections 2.1.2-2.1.6 (steps 7-9), chapter total at most 7,000: yes.
  2. Interview: 10 questions with senior-depth answers and follow-ups: yes.
  3. Introduce tsx at first use: yes.
  4. Name "virtual DOM" in 2.1: no; the Part plan gives it to 2.2.
  5. Back the paraphrased `tone="error"` compiler error with a broken/ file: yes.
  6. Escape the literal yen sign in money.test.ts: yes ("¥").
  7. Restate "one root per app" as an opinion with a reason: yes.
  8. Trim 2.1.1: no; the chapter budget is raised instead.

## 2026-11-18 — Chapter 2.2 plan (approved automatically)

Plan: course/plans/chapter-2.2.md. Sections (book/02-react/): 2.2.1 Why this matters,
objectives and prerequisites; 2.2.2 Reconciliation and the virtual DOM; 2.2.3 Component
identity: type and position in the tree; 2.2.4 Keys in lists and Fragments; 2.2.5
Resetting state on purpose with a key; 2.2.6 Guided lab: cart lines with stable keys;
2.2.7 Common mistakes and debugging clinic; 2.2.8 Exercises; 2.2.9 Interview questions;
2.2.10 Self-check quiz; 2.2.11 Summary, cheat sheet and further reading; 2.2.12 Answer
Key.

- Default anatomy mapping with four core sections (12 sections in all). Placement
  choice within it: Fragment is taught in the keys section (2.2.4), not in a section of
  its own, because keyed Fragments are a list concern and the concept is small.
- No deviation from course/plans/part-02.md. Additions: the terms mount, unmount,
  remount (2.2.3) and fiber (2.2.2, term only) are defined here; no chapter owns them
  and 2.1 used `root.unmount` without a definition.
- Updates in all examples come from calling root.render again with new props, never from
  event handlers or state setters (Chapter 2.3). useState appears only as
  `useState(initial)` with the one-line explanation part-02.md section 4 allows.
- Lab: creates web/src/cart/CartLines.tsx and CartLines.test.tsx; App.tsx unchanged
  (Chapter 2.3 mounts the cart). The index-key "before" state is kept reproducible in
  examples/2.2/lab/.
- Budget 6,550 prose words (Part plan target 5,800; the full range is allowed by the
  automatic-mode decision): interview 950 (11 questions), Answer Key 700, core 2,950.
- A probe showed `<><Child /></>` -> `[<Child />]` resetting state in React 19.3.1, which
  differs from the react.dev Fragment caveat; 2.2.4 prints only its own real results.

## 2026-11-18 — Section 2.2.2 example choices

- happy-dom 21.0.4 delivers MutationObserver records to the callback during `act`, so
  `observer.takeRecords()` after `act` returned an empty list (verified with a probe).
  render-no-commit.tsx therefore collects records in the callback; real output shows no
  mutations for identical output and one `characterData` mutation for changed text.
- The type-change mistake (reconcile-type-change.tsx) is a runtime bug, so it lives in
  examples/2.2/, not broken/; no compiler errors are quoted in 2.2.2.
- No discrepancy with react.dev found for the two heuristics; fiber gets a `::: version`
  note as an implementation detail. The O(n^3) figure for general tree diffing is
  attributed to the legacy React documentation (legacy.reactjs.org "Reconciliation",
  listed for 2.2.11 further reading).

## 2026-11-18 — Section 2.2.3 example choices

- identity-position.tsx shows a mount through `useState(hint)` written to a
  `data-mount-hint` attribute (no setter, no logging during render), and adds a third
  variant (SummaryPanel: a `false` sibling before the field keeps its slot) to back the
  "rendering nothing keeps a slot" rule with real output.
- happy-dom 21.0.4 supports `input.focus()` and `document.activeElement` once the
  container is appended to `document.body`; after the nested-definition remount the
  active element is BODY (verified in identity-nested-definition.tsx). The 2.2 plan's
  "not verified yet" item for focus is resolved.
- Both mistakes are runtime bugs, so nothing was added under examples/2.2/broken/; no
  compiler errors are quoted. Calling a component as a function is stated in prose
  only (cross-reference to 2.1.8), without an example. No discrepancy with react.dev
  "Preserving and Resetting State" was observed, so no `::: version` note.
- Glossary: mount, unmount and remount get one row each.

## 2026-11-18 — Section 2.2.4 example choices

- Fragment identity re-tested carefully (React 19.3.1, happy-dom 21.0.4, client render
  with `act`, child inside a component, at the root and inside a `<div>`, with and
  without keys). `<><Child /></>` -> `[<Child />]` (unkeyed) KEEPS state, in agreement
  with the caveat on react.dev/reference/react/Fragment. The chapter plan's earlier
  probe result (reset) was not reproduced; the plan's probe also reported
  `[<Child />]` -> `<><><Child /></></>` resetting, which is the documented two-level
  case and may have been confused with it. A keyed one-element array and a second
  Fragment level both reset. fragment-identity.tsx prints these four cases; the
  `::: version` note names the react.dev page and says the results agree with it.
- The unkeyed-array case prints React's missing-key warning on stderr; 2.2.4 hides it
  with `2>/dev/null` (shown in the command) and leaves reading the warning to 2.2.7.
- key-as-prop error captured from examples/2.2/broken/ (new tsconfig.json, a copy of the
  2.1 pattern): TS2339 "Property 'key' does not exist on type 'CartRowProps'".
- Prose 918 words against a budget of 850 (within 10%).

## 2026-11-19 — Section 2.2.5 example choices

- Three examples: key-reset.tsx (stale draft without key, reset with key, node identity
  shows the remount cost), key-wrong-element.tsx (key on an inner `<div>`: the textarea
  is recreated but fed the stale draft held above the key), and key-unstable.tsx, added
  beyond the plan's two files so the second mistake (a key that changes too often) has
  real output: an `${id}:${savedAt}` key remounts on autosave, losing typed text and
  focus; `order.id` keeps both. Updates still come from root.render, with no setters.
- The security paragraph (multi-tenant draft leak) is prose only, without an example.
- Behavior matches react.dev/learn/preserving-and-resetting-state ("Resetting a form
  with a key", fetched 2026-11-19); no `::: version` note needed.
- Step 6 ("what if") is covered by the moved-key variations under "What if the key
  moves? Two common mistakes", which also serve as step 7.
- Prose 645 words against a budget of 600 (within 10%).

## 2026-11-19 — Section 2.2.6 lab choices

- acme-orders/web/test/render.tsx gains `rerender(ui)` (same root, inside StrictMode).
  The chapter plan listed no changed files, but its lab test must re-render with new
  props (Section 2.1.5) while importing this helper; the change is additive and the
  existing tests are unchanged. Later labs may use `rerender`.
- The root tsconfig.json now also includes `acme-orders/web/test/**/*`, so tsx applies
  the react-jsx transform to render.tsx when examples/2.2/lab/cart-lines-index-key.test.tsx
  imports it from the repository root (without it: "React is not defined"). The example
  then runs with two React copies (root and acme-orders node_modules). That works for
  CartLines, which uses no hooks; it is not verified for components with hooks, so
  later examples must check it before relying on it.
- The failing "before" output is captured with `| sed '/^ *at /,$d'` to drop the stack
  trace, which contains absolute local paths.
- Step 1 shows the full index-keyed CartLines.tsx; Step 4 shows the fixed `map` as an
  excerpt, so the final acme-orders file matches the book. The test file is shown as two
  consecutive excerpts that together equal the file. A temporary revert to index keys
  (not kept) made the note and reorder tests fail, as the text states.
- Prose 652 words against a budget of 600 (within 10%).

## 2026-11-19 — Examples must not import acme-orders code

- Section 2.2.6's example under examples/2.2/lab/ imports acme-orders/web files, so it
  loads two copies of React (root node_modules and acme-orders/node_modules). That only
  works for components without hooks; with hooks it fails ("Invalid hook call").
- Rule from now on: files under examples/ never import from acme-orders/. A lab that
  shows a failing version keeps it inside acme-orders/web/ (for example a test file that
  is run on purpose with its real failing output) and runs it from acme-orders/.
- The Chapter 2.2 review moves examples/2.2/lab/ accordingly, updates 2.2.6 with the
  real output, and removes acme-orders/web/test from the root tsconfig.json include.

## 2026-11-19 — Section 2.2.7 clinic choices

- Warnings are shown with `2>&1 | fold -s -w 90` in the command. In React 19.3.1 under
  Node and happy-dom, the key warnings print without a component stack; the text
  matches the plan's 2026-11-18 probe. No `::: version` note: nothing contradicts
  react.dev.
- Duplicate keys: the real symptom (React 19.3.1, happy-dom 21.0.4) is a duplicated row
  after an insertion and two stale rows left after removal; the text says the exact
  wrong output is unsupported and may differ. Fix shown: composite key
  `${productId}:${size}`.
- clinic-key-prop-read.tsx adds `key?: string` to the props type so the file
  type-checks; that is the realistic way to reach the runtime warning, and the text
  says never to do it.
- "No key warning in production" rests on a throwaway probe (renderToStaticMarkup with
  NODE_ENV=production printed no warning); `act` is not exported by the production
  build of react, so the client examples cannot run with NODE_ENV=production. The probe
  output is not quoted.
- DevTools: react.dev/learn/react-developer-tools (fetched 2026-11-19) mentions the
  Components and Profiler panels and inspecting props and state, but not highlighting
  updates, keys or remounts; the section describes only what the page states and says
  so. Resolves the plan's last "not verified yet" item.
- Prose 440 words against a budget of 400 (within 10%).

## 2026-11-19 — Section 2.2.8 exercises

- Six exercises, two per tier, instead of the plan's three: guided ex-sorted-list.tsx
  and ex-customer-reset.tsx; independent ex-order-summary-dl.tsx and
  ex-compact-panel.tsx; challenge ex-identity.test.tsx and ex-key-warnings.test.tsx,
  all in examples/2.2/solutions/. The three added exercises practice 2.2.5 (key reset),
  2.2.3 (slots) and 2.2.7 (key warnings). Each was probed with a throwaway run; notes in
  course/plans/chapter-2.2.md under "Exercise solution notes".
- The OrderSummary exercise no longer reuses the 2.1 solution file, which imports
  money.ts from acme-orders/; per the 2026-11-19 rule, the solution copies Money and
  formatMoney into its own file.
- As in 2.1.9, the section holds no code or output; exercises are prose in
  `::: exercise` callouts. Prose 218 words against a budget of 200 (within 10%).


## 2026-11-19 — Section 2.2.9 interview

- Eleven questions as planned. Model answers run about 55-70 words, below the plan's
  70-100, because eleven answers of 70+ words plus questions and follow-ups exceed the
  section budget of 950 (+10%); the budget wins. Prose 1,010 words.
- No code or output in the section; answers cite the chapter's example files by name.
  Follow-up notes for 2.2.12 are in course/plans/chapter-2.2.md under "Interview
  follow-up notes".

## 2026-11-19 — Section 2.2.11 summary

- Same format as 2.1.12: the cheat sheet is one runnable, type-checked file
  (examples/2.2/cheat-sheet.tsx) whose comments state the chapter's rules; it uses
  `useState` only as the mount-time read already used in 2.2.3-2.2.5. Further reading
  lists exactly the five pages named in the chapter plan, each fetched on 2026-11-19.
- Chapter total after 2.2.11 is 6,286 prose words, so the Answer Key (2.2.12) must stay
  between 700 and 714 prose words to keep the chapter within 7,000.

## 2026-11-19 — Section 2.2.12 answer key

- All six exercise solutions are written in full (the plan named three; 2.2.8 has six).
  Files in examples/2.2/solutions/ import nothing from acme-orders/; ex-order-summary-dl
  copies Money and formatMoney from Section 2.1.7 and splits its HTML output at
  `</dd><dt>` so output lines stay within 90 characters.
- Code blocks and outputs in the section were inserted by a script that reads the files
  and runs the commands, so nothing was typed by hand. Quiz output matches the plan's
  "Quiz answer notes" exactly.
- Prose 703 words; chapter total 6,989 (within 7,000). No glossary terms. The chapter
  stays "in progress" until its review; Next is 2.3.1.

## 2026-11-19 — Chapter 2.2 review

Findings: reviews/chapter-2.2.md. Decided automatically (fully automatic mode).

- Applied: the failing lab version moved from examples/2.2/lab/ to
  acme-orders/web/test/before/ (CartLinesIndexKey.tsx, cart-lines-index-key.failing.tsx,
  skipped by `npm test`), run from acme-orders/ with real output in 2.2.6; root
  tsconfig.json includes only examples/2.*.
- Applied: 2.2.7's production claim is backed by examples/2.2/clinic-missing-key-modes.tsx
  (no `act`, runs in both modes); real output shows the warning only in development.
- Applied in part: interview answers Q1, Q4, Q7, Q8, Q9 deepened (69-84 words); Q2, Q5,
  Q6, Q10 stay at 63-67 words because the chapter is at the 7,000 cap.
- Applied: removed 2.2.6's unshown "temporary revert" result (points to Step 3's run).
- Applied: 2.2.4 incident wording (removal, not insertion); 2.2.6 test description
  (node identity, not "what a packer sees"); 2.2.5 privacy overclaim softened.
- Applied: "React DevTools" cross-referenced to 2.2.7 in 2.2.4; "SKU" expanded.
- Applied: words traded from 2.2.1, 2.2.6 and 2.2.7 without loss of meaning; four
  over-long prose paragraphs reflowed. Chapter total 6,999 prose words.
- Declined: 2.2.6 Step 1 keeps the `// file:` title for the first, index-keyed version
  of CartLines.tsx (differs from disk only by the Step 4 excerpt), as a lab shows a file
  evolving.
- Declined (out of scope): examples/2.1/solutions/ex-order-summary.tsx and
  ex-pure.test.tsx still import money.ts from acme-orders/; fix in a 2.1 touch-up or the
  Part 02 review.
- Chapter 2.2 status: complete. Next stays 2.3.1.

## 2026-11-19 — Planning rules from the Chapter 2.2 review

- Chapter plans from 2.3 on target about 6,600 prose words, leaving ~400 words of
  headroom under the 7,000 cap for review fixes (2.1 and 2.2 both ended at the cap).
- Interview sections: 10 questions with model answers of 80-100 words each (about
  1,000 words). Depth beats count; the brief's minimum is 8.
- Known leftover for the Part 02 review: two files in examples/2.1/solutions/ import
  from acme-orders/, which breaks the 2026-11-19 rule; make them self-contained.

## 2026-11-19 — Chapter 2.3 plan (approved automatically)

Plan: course/plans/chapter-2.3.md. Sections (book/02-react/): 2.3.1 Why this matters,
objectives and prerequisites; 2.3.2 State and useState: a component's memory; 2.3.3
State as a snapshot: updater functions and batching; 2.3.4 Immutable updates and
useReducer; 2.3.5 State design: derived state, lifting state up and controlled inputs;
2.3.6 Guided lab: the cart reducer and totals; 2.3.7 Common mistakes and debugging
clinic; 2.3.8 Exercises; 2.3.9 Interview questions; 2.3.10 Self-check quiz; 2.3.11
Summary, cheat sheet and further reading; 2.3.12 Answer Key.

- Default anatomy mapping with four core sections (12 sections). Placement choices:
  "event handler" (owned by no chapter) is defined in 2.3.2; immutable update shares
  2.3.4 with useReducer; derived state, lifting state up and controlled/uncontrolled
  inputs share 2.3.5. Also defined here: snapshot (2.3.3), lazy initializer (2.3.2).
- Budget 6,600 prose words (target rule of 2026-11-19): core 3,000, interview 1,000
  (10 questions, 80-100-word answers), Answer Key 700, clinic 350.
- Toolchain finding (probe 2026-11-19): react-dom checks for a DOM when first loaded,
  so registering happy-dom in a file's body after a static react-dom import leaves
  `onChange` dead for input events (clicks still work). Examples import a setup module
  examples/2.3/dom.ts first; typing uses the native value setter plus a bubbling
  `input` event (plain `input.value =` did not fire `onChange`).
- Lab additions beyond part-02.md row 2.3 (additive; existing tests unchanged), decided
  in automatic mode: web/src/cart/Cart.test.tsx; web/test/dom.ts, with render.tsx
  importing it first and gaining a `type` helper; money.ts gains `roundHalfEven` and a
  basis-point tax helper (named policy: tax once on the subtotal, half to even);
  ProductCard/ProductList gain optional `onAdd`; CartLines gains optional controlled
  quantity and remove controls. Cart.tsx owns the reducer and renders catalog and cart
  (lifting state up), so Chapter 2.4 still changes Cart.tsx as the Part plan says.

## 2026-11-19 — Section 2.3.2 example choices

- examples/2.3/dom.ts registers happy-dom, sets `IS_REACT_ACT_ENVIRONMENT`, and exports
  `type(input, text)` and `cleanup()`; every client example imports it first. The
  section explains the import order in two sentences as a test-environment detail and
  shows the file.
- local-variable.tsx also re-renders from outside and clicks once more, so "the
  variable restarts on every render" rests on real output (the handler's variable grew
  to 3 while the screen stayed at 0; after the re-render it printed 1).
- The lazy initializer is shown inside quantity-picker.tsx (a demo-only call counter:
  2 calls for two cards across five clicks) instead of a separate file.
- hook-after-return.tsx prints both the dev warning "React has detected a change in the
  order of Hooks ..." (with its call-order table) and the error "Rendered more hooks
  than during the previous render." (React 19.3.1, happy-dom 21.0.4); it also runs the
  fixed component. Resolves the plan's "not verified yet" item on which one prints.
- broken/usestate-null.tsx gives TS2353 ("'id' does not exist in type '(prevState:
  null) => null'"), not TS2345: tsc reports the failed match against the setter's
  function form. The text says so and points to Section 2.3.3.
- No behavior differed from react.dev, so no `::: version` note. Prose 823 words
  against a budget of 750 (within 10%). Trailing spaces left by `fold -s` are removed
  from pasted output lines.

## 2026-11-19 — Section 2.3.3 example choices

- Five examples: snapshot.tsx (set, then report: the message shows the old value;
  fixed by computing `next` once), updater-queue.tsx (three values give 1, three
  updaters give 3, mixed queue `n + 5`, updater, `42` gives 42 with the updater running
  during the render, after the handler finished), batching.tsx (three updates, one
  render; two updates before and two after an `await`, one render each; the handler
  still reads its own render's `qty` after the `await`), stale-timeout.tsx (two fast
  clicks with a 10 ms timer: 1 with `qty + 1`, 2 with an updater; real timers inside
  `act`), bail-out.tsx.
- Bail-out (React 19.3.1, happy-dom 21.0.4): setting the current value again rendered
  nothing; the first repeat after a change called the component once but skipped its
  child; the next repeat rendered nothing. This matches react.dev's wording ("may still
  need to call your component before skipping the children", fetched 2026-11-19 from
  react.dev/reference/react/useState), which the section quotes; resolves that plan
  item. No behavior differed from react.dev, so the only `::: version` note is the
  planned one on automatic batching. flushSync verified to exist in react-dom 19.3.1.
- No compiler error in this section (the plan lists no broken/ file for 2.3.3).
- Prose 745 words against a budget of 700 (within 10%).

## 2026-11-19 — Section 2.3.4 example choices

- nested-update.ts is .ts, not the plan's .tsx, because it has no JSX (the plan's own
  rule: .ts when a file contains no JSX). The notes reducer (add, toggle, remove, a
  200-character limit, `createNotes` as the `init` function) is the section's one
  reducer example; the small "toggle/counter" reducer appears only in the broken/
  files (a door reducer for the missing case, a count reducer for the old generic),
  to stay within the 800-word budget.
- Added examples/2.3/broken/reducer-old-generic.tsx: `useReducer<Reducer<S, A>>(...)`
  gives TS2558 "Expected 2 type arguments, but got 1." with @types/react 19.3.0; shown
  under the planned `::: version` note on type inference.
- Real behavior (React 19.3.1, happy-dom 21.0.4): `setNotes(notes)` after `push` did
  not call the component at all; a mutating reducer returning the same state DID call
  the component once (render 2) but left the screen unchanged, and the next action
  (toggle) revealed the hidden note. This matches react.dev's "may still need to call
  your component" wording, so no extra version note. The first render's array was
  shown to contain the pushed note (snapshot changed under it).
- Prose 785 words against a budget of 800.

## 2026-11-19 — Section 2.3.5 example choices

- Five examples as planned: stored-vs-derived.tsx ("+ lamp" forgets the stored total:
  $69.50 stays while the derived cart shows $115.00), selected-id.tsx (the copy keeps
  the old price after a price raise), lift-state.tsx, controlled-sku.tsx (controlled
  SKU and uncontrolled note side by side, with a demo-only render counter),
  prop-copy.tsx (copied prop, read prop, and a draft reset by key in one file).
- Toolchain finding (happy-dom 21.0.4): clicking a submit button inside a form that is
  not attached to the document does not submit it (as in browsers, a detached form is
  not submitted). controlled-sku.tsx appends its container to `document.body`; other
  examples keep detached containers.
- Real behavior (React 19.3.1): every controlled keystroke rendered the owner once,
  including characters the onChange filter dropped (7 keystrokes, 7 renders); typing
  into the uncontrolled note rendered nothing. Matches react.dev; no `::: version`
  note. No compiler error in this section (the plan lists no broken/ file).
- Prose 820 words against a budget of 750 (within 10%).

## 2026-11-19 — Section 2.3.6 lab choices

- `cartTotals(lines, taxRateBps)` returns `null` for an empty cart (an empty cart has
  no currency to total in) instead of zero amounts; Cart.tsx hides the totals then.
  This keeps the plan's two-argument signature without inventing a default currency.
- money.ts gains `roundHalfEven(numerator, denominator)` (exact, BigInt division,
  RangeError for unsafe integers or a non-positive denominator), `taxOf(amount,
  rateBps)` and `BASIS_POINTS_PER_UNIT = 10_000`. Policy: tax computed once on the
  subtotal, in integer minor units, rounded half to even.
- web/test/render.tsx exports `click(element)` as well as the planned `type(input,
  text)`; both wrap `act`, so test files never import React themselves (which keeps
  render.tsx, and with it dom.ts, the first React-related import). The `after` hook
  that unregisters happy-dom moved into dom.ts with the registration.
- Buttons are labeled by text ("Add Mug to cart", "Remove Mug") so tests find them by
  name; `MAX_QUANTITY = 99` is exported from cartReducer.ts and used as the quantity
  input's `max`. ProductCard/ProductList/CartLines tests and web/test/before/ were
  re-run unchanged: all pass, and the before/ test still fails with
  `'' !== 'gift wrap'`.
- Plan item resolved: `type="number"` inputs in happy-dom 21.0.4 deliver `onChange`
  like text inputs (Cart.test.tsx), and a rejected edit ("0") leaves the controlled
  value at "3". A throwaway probe also confirmed that importing dom.ts after
  react-dom/client makes only the typing test fail; the book does not quote it.

## 2026-11-19 — Section 2.3.7 example choices

- The plan's examples/2.3/clinic-setter-in-render.tsx became
  examples/2.3/broken/setter-in-render.tsx: `onClick={setQty(qty + 1)}` does not
  type-check (TS2322, `void` not assignable to `MouseEventHandler<HTMLButtonElement> |
  undefined`), so it cannot live in the type-checked examples. The book shows the real
  tsc error and then runs the same file with tsx (types stripped), which throws "Too
  many re-renders. React limits the number of renders to prevent an infinite loop."
  (React 19.3.1). Running a broken/ file is allowed; it is still excluded from
  typecheck:examples.
- The plan's clinic-uncontrolled-to-controlled.tsx is named
  clinic-uncontrolled-switch.tsx: the run command with the longer name was 91
  characters, over the 90-character limit.
- Real behavior (React 19.3.1, happy-dom 21.0.4): the mutating reducer under
  `<StrictMode>` showed "Mug,Mug" after one click, with no warning; `value` without
  `onChange` warned and the field stayed "1" after typing "3"; the undefined-to-defined
  switch warned but the field still showed the typed text. All match react.dev; no
  `::: version` note. No production run is shown (Strict Mode being development-only is
  taught and run in Section 2.1.6).
- Prose 382 words against a budget of 350 (within 10%).

## 2026-11-19 — Section 2.3.8 exercise choices

- The split-bill challenge splits by integer weights (equal shares are weights of 1),
  so largest remainder matters beyond a plain equal split; ties go to the earlier payer.
- The undoable challenge imports the notes reducer from examples/2.3/notes-reducer.ts
  (an example file, not acme-orders/); an inner action that returns the same state adds
  no history entry.
- The derived-state exercise uses cart lines (selected line copy and stored item count)
  rather than repeating the product list of examples/2.3/selected-id.tsx.

## 2026-11-19 — Section 2.3.9 interview

- Ten questions as planned, with shortened wording so the section fits 1,100 prose
  words: question 3 drops "how do you force a synchronous update" from its heading (the
  answer still covers `flushSync`), question 8 asks about the stored total and rounding
  (the answer defines derived state). Model answers are 82-87 words.
- Answers cite only examples/2.3/ files and the lab by section; no new code or output.
  Every cited example was re-run with Node 26.13.1 and its output matched the book.
- Follow-up answers for 2.3.12 are in course/plans/chapter-2.3.md, "Interview follow-up
  notes".

## 2026-11-19 — Section 2.3.10 quiz

- Nine short-answer questions as planned (same format as 2.2.10), three of them "what
  does this print" with code in examples/2.3/quiz/ (q1-queue.tsx: snapshot plus a mixed
  updater queue; q4-push.tsx: mutation bail-out revealed by an unrelated update;
  q7-initializer.tsx: eager vs lazy initializer call counts). Each imports
  `../dom.ts` first and renders without `<StrictMode>`. Lifting state up has no quiz
  question (interview question 9 and the lab, Section 2.3.6, cover it)
  to keep the section at 155 prose words. Answers and real output are in the chapter plan.

## 2026-11-19 — Section 2.3.11 summary and cheat sheet

- examples/2.3/cheat-sheet.tsx renders a cart (no `<StrictMode>`): `ProductCard` with a
  lazy initializer and a "+2" button calling an updater twice, `Cart` with
  `useReducer` (lines only; adding an existing product merges; quantity outside 1-99
  returns the same state), a derived total and two controlled inputs. Real run: typing
  "0" into the quantity kept "3" but still counted one `Cart` render (renders 3); the
  file's comment names this as the Section 2.3.3 bail-out detail rather than hiding it.
- Further reading: all 12 react.dev pages listed in the chapter plan loaded on
  2026-11-19 and match their descriptions; grouped in four bullets.

## 2026-11-19 — Section 2.3.12 answer key

- Exercise solutions written in examples/2.3/solutions/ as the plan notes describe;
  outputs match the 2.3.8 probes. Additions beyond the notes: ex-order-status.test.ts
  also checks that `shipped` from pending returns the same object; ex-undoable.ts adds
  `initHistory` and a test that a new action clears the redo stack; ex-split-bill.test.ts
  adds a parts-sum-to-total test (including `Number.MAX_SAFE_INTEGER` and a zero weight)
  and RangeError cases. Interview notes shortened from the plan's follow-up notes to keep
  the section at 722 prose words (chapter 6,996, under the 7,000 cap).

## 2026-11-19 — Chapter 2.3 review

Review: reviews/chapter-2.3.md (fully automatic mode). Status set to complete; prose
6,994 words. All 40 pasted outputs re-run and matched; npm test (23), typecheck and
build:web re-pasted after decision 1.

1. Applied: `cartTotals` throws RangeError for an unsafe subtotal (unchecked at a zero
   tax rate before); new cartReducer test; one sentence in 2.3.6. Additive to the lab
   in plan section 3.
2. Applied: merged the two Section 2.3.5 objectives in 2.3.1 (lists 28% -> 24%).
3. Applied: 2.3.5 file-input claim corrected (scripts can clear, never choose a file).
4. Applied: 2.3.3 version note says "listeners added with `addEventListener`" instead
   of the undefined "native event handlers".
5. Applied: 2.3.2 duplicate `type` helper paragraph folded into the setup paragraph.
6. Applied: reflowed over-long and broken prose lines in 2.3.1, 2.3.2, 2.3.3, 2.3.7.
7. Declined: renaming clinic files to the plan's names (current names are accurate).
8. Declined: 2.3.11 list share (Further reading is a reference list, not teaching).
9. Declined: deepening interview answers/Answer Key (meet the plan; 7,000 cap).
10. Declined: 2.2.6 outputs and file blocks show Chapter 2.2's lab state, as before.

## 2026-11-19 — Section budgets are ceilings from Chapter 2.4

- Chapters 2.1-2.3 each ended at the 7,000 cap because sections used the +10% allowance,
  leaving reviews no room to add depth. From Chapter 2.4, a section's word budget is a
  ceiling (aim for 90-100% of it); only the chapter plan's total of about 6,600 leaves
  the review its headroom.
- Lab outputs pasted in earlier chapters (test counts, build sizes) show the state of
  acme-orders at that chapter; later labs change them. That is expected, not drift.

## 2026-11-19 — Chapter 2.4 plan (approved automatically)

Plan: course/plans/chapter-2.4.md. Sections (book/02-react/): 2.4.1 Why this matters,
objectives and prerequisites; 2.4.2 Effects: synchronizing with an external system;
2.4.3 Dependencies, race conditions and Effect Events; 2.4.4 Refs: values that do not
render, and DOM nodes; 2.4.5 Layout effects and imperative escape hatches; 2.4.6 Custom
hooks: reusing stateful logic; 2.4.7 Guided lab: a per-tenant persisted cart and focus
after add; 2.4.8 Common mistakes and debugging clinic; 2.4.9 Exercises; 2.4.10
Interview questions; 2.4.11 Self-check quiz; 2.4.12 Summary, cheat sheet and further
reading; 2.4.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement choices: the
  four effect terms share 2.4.2; race conditions and useEffectEvent share 2.4.3; the
  four ref terms share 2.4.4; useLayoutEffect, useImperativeHandle and Fragment refs
  share a brief 2.4.5 with shared steps 7-9. Also defined (owned by no chapter):
  external system (2.4.2), reactive value (2.4.3); the Strict Mode glossary row is
  extended for double-invoked effects.
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. The Part plan's 7,000 target
  is not used (it equals the cap); 6,600 is within 10% of it, so not a deviation.
- No deviation from course/plans/part-02.md. Lab additions (additive, decided in
  automatic mode): `isCartState` guard in cartReducer.ts (+ tests); Cart.tsx takes a
  `tenantId` prop and replaces useReducer with `useLocalStorageState` plus
  `setCart((c) => cartReducer(c, action))` (the reducer stays the pure core);
  CartLines.tsx gains an optional ref-callback prop for quantity inputs; focus after
  add uses `flushSync` in the handler, not an effect; App.tsx passes
  `tenantId="acme-demo"` until Chapter 2.5's tenant context. Storage key
  `acme-orders:cart:<tenantId>:v1`; stored data validated on read; the hook test is
  `.tsx`. Fallback if the in-render key-change pattern misbehaves: `key={tenantId}` on
  Cart (Section 2.2.5), to be logged by the 2.4.7 writer.
- Verification (Part plan section 8 "To verify at chapter time"), 2026-11-19:
  useEffectEvent and Activity are stable. react.dev/blog/2025/10/01/react-19-2 lists
  `<Activity>` and `useEffectEvent` as new features of the React 19.2 release on npm;
  https://react.dev/reference/react/useEffectEvent and
  https://react.dev/reference/react/Activity carry no canary or experimental badge;
  react.dev/blog/2026/09/09/react-19-3 lists only bug fixes for both. Both are exported
  by react 19.3.1 and typed in @types/react 19.3.0; a local probe ran useEffectEvent
  from an effect. Fragment refs: "now stable in React 19.3" (19.3 blog post); a probe
  received a FragmentInstance from `<Fragment ref>`. Ref as a prop, ref-callback
  cleanup and the forwardRef deprecation plan confirmed on
  react.dev/blog/2024/12/05/react-19. Activity stays owned by Chapter 2.7 and is not
  named in 2.4.
- Not verified yet (writers check before use): FragmentInstance.focus() in happy-dom;
  the exact "Maximum update depth exceeded" output; the tsc errors for `useRef()`
  without an argument, implicit ref-callback returns and async effect callbacks; the
  key-change pattern under StrictMode; `flushSync` then `focus()` inside `act`; the
  further-reading URLs.

## 2026-11-19 — Section 2.4.1 choices

- "Tenant" and `localStorage` are glossed inline in 2.4.1 (one clause each) because the
  scenario needs them before Chapter 2.5 and 2.4.7 use them; no glossary rows (neither
  is owned by Part 02 section 3). Effects and refs are cross-referenced forward to
  Sections 2.4.2 and 2.4.4.
- Objectives are seven one-line bullets with a bare section number "(2.4.2)" instead of
  "see Section 2.4.2", to keep bullets under 25% of the section's lines and the section
  at its 350-word ceiling (350 exactly).

## 2026-11-19 — Section 2.4.2 choices

- examples/2.4/dom.ts is examples/2.3/dom.ts plus `sleep(ms)`, as the plan specifies.
- The leak examples count listeners by dispatching one event and counting handler calls
  (happy-dom has no listener-count API). effect-missing-cleanup.tsx keeps a separate
  counter per component, because the leaky variant's listeners stay on `window` for the
  rest of the run. effect-subscribe.tsx reads `navigator.onLine` (true in happy-dom).
- Real behavior matched react.dev in React 19.3.1 (no version deviation): Strict Mode
  logged connect, disconnect, connect on mount and disconnect on unmount.
- The plan's "testing" point is taught in prose against the examples' own assertions
  (title, listener calls before and after unmount); no separate test file.

## 2026-11-20 — Section 2.4.3 choices

- examples/2.4/stale-interval.tsx keeps the plan's file name but uses a fake clock
  (an `EventTarget` fired once per `act`) instead of `setInterval`. A probe with a real
  10 ms interval inside one `act(() => sleep(55))` showed that `act` queues every state
  update until its scope ends, so the "listed dependency" variant stayed at 1 and the
  output did not match browser behavior; one tick per `act` is deterministic and does.
- The race variants (broken, ignore flag, flag without cleanup as the what-if, abort)
  share one file, examples/2.4/race-condition.tsx, as the plan allows. The fake API
  answers A-1 after 60 ms and B-2 after 10 ms; the final screen is shown after both.
- examples/2.4/effect-event.tsx also serves as the "silenced dependency list" mistake
  (`LocaleSilenced`), so no separate file. Real behavior in React 19.3.1 matched
  react.dev (no version deviation): the Effect Event variant connected once and used
  the latest locale.
- The lint version note names no plugin version: the react.dev useEffectEvent reference
  (fetched 2026-11-20) says eslint-plugin-react-hooks enforces Effect Event call sites
  but gives no version number.

## 2026-11-20 — Section 2.4.4 choices

- examples/2.4/broken/tsconfig.json is a copy of examples/2.3/broken/tsconfig.json
  (comment updated); errors are captured with `npx tsc -p examples/2.4/broken | grep
  <stem> | fold -s -w 90`, and with `grep -A2` for ref-callback-return so the
  continuation lines naming `void | (() => VoidOrUndefinedOnly)` are shown.
- Verified (React 19.3.1, @types/react 19.3.0, happy-dom 21.0.4): `useRef<T>()` without an
  argument fails with TS2554 "Expected 1 arguments, but got 0"; an expression-bodied ref
  callback fails with TS2322; a ref-callback cleanup that returns a value (for example
  `() => map.delete(id)`, a boolean) is also rejected, so the examples use a block body.
  `flushSync` inside `act` commits the new input before the handler's next line and
  `focus()` then moves `document.activeElement` (container attached to `document.body`).
  Real behavior matched react.dev (no version deviation).
- ref-vs-state.tsx follows the plan's "click counter in a ref vs state"; the interval-id
  use is named in prose only. The `let` variant loses its count only after a re-render,
  so the example re-renders from the parent before reporting.
- ref-focus.tsx watches React set and clear a ref with a ref object created outside
  React (`{ current: null }` typed `RefObject`), to show `null` after removal without
  reading a ref during render elsewhere.
- One `::: version` callout covers ref as a prop, ref-callback cleanup, the forwardRef
  deprecation plan and the two @types/react 19 rules, to stay within the 650-word ceiling.

## 2026-11-20 — Section 2.4.5 choices

- Verified (React 19.3.1, happy-dom 21.0.4): `FragmentInstance.focus()` moves
  `document.activeElement`, but happy-dom treats every connected element as focusable.
  React's focus() calls `focus()` on each node in order until a focus event fires
  (react-dom-client.development.js, setFocusIfFocusable), so in happy-dom a leading
  `<h3>` or `<label>` received focus where a browser would skip it to the input. The
  example therefore puts the inputs first, and the prose says why. The 2.4.9 Challenge 2
  solution (FocusGroup) must also put a focusable element first, or explain the
  difference. Not a React deviation: react.dev's description holds in a browser.
- layout-effect-order.tsx reads `getBoundingClientRect().height` once to show that
  happy-dom reports 0 (the plan said "measures nothing"; reading it makes the limitation
  visible in real output instead of only in prose).
- The shared mistake has a runnable example, imperative-handle-push.tsx (PushedCart vs
  PropsCart), so step 7 has real output. useImperativeHandle and Fragment refs matched
  react.dev (no version deviation); the useImperativeHandle handle keys are read in a
  click handler, not during render (2.4.4 rule).

## 2026-11-20 — Section 2.4.6 choices

- The "two components calling useOnlineStatus" what-if is shown in the smallest example
  itself (HeaderStatus and CheckoutButton; a demo-only subscription counter shows 2, then
  0 after unmount), so no separate file. The conditional-call what-if refers to Section
  2.3.2 without a new run, as the plan allows.
- use-debounced-value.test.tsx uses real timers inside `act` (waits of 20 and 60 ms
  against a 50 ms delay) and records searches in an effect of the test component; the
  assertion `["", "ACM"]` shows that three keystrokes give one search after mount.

## 2026-12-04 — Chapter 3.1 plan (approved automatically)

Plan: course/plans/chapter-3.1.md. Sections (book/03-nextjs/): 3.1.1 Why this matters,
objectives and prerequisites; 3.1.2 App Router: a file-system router on top of React
Server Components; 3.1.3 Route segments, nested layouts and the root layout; 3.1.4
Pages and rendering: the `page.tsx` file and async params; 3.1.5 Route groups and
private folders: organizing without changing URLs; 3.1.6 Guided lab: scaffolding the
Acme Next.js app and one storefront page; 3.1.7 Dynamic routes: `[slug]`,
`[...catchAll]`, `[[...optional]]` and `generateStaticParams`; 3.1.8 Common mistakes
and debugging clinic; 3.1.9 Exercises; 3.1.10 Interview questions; 3.1.11 Self-check
quiz; 3.1.12 Summary, cheat sheet and further reading; 3.1.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement choices
  (not deviations): App Router is defined in 3.1.2; the four file-convention terms are
  introduced once in 3.1.2 and re-referenced across 3.1.3-3.1.7; `loading.tsx`,
  `error.tsx`, `not-found.tsx` are file conventions here, with Suspense / Error Boundary
  semantics in Chapter 3.3; the segment-character terms (`[slug]`, `[...slug]`,
  `[[...slug]]`) introduce `generateStaticParams` as a name only (full coverage 3.4).
- No deviation from course/plans/part-03.md. Lab additions: zero — the plan's row 3.1
  is exact. The cross-import between `web-next/` and `web/src/domain/` is not used
  in 3.1 (the lab's first page is a placeholder, no domain access); the
  `web-next/src/acme-shared/` re-export shell, if later chapters need it, is created
  by the chapter that introduces the import.
- Budget: section budgets are ceilings (course/decisions.md 2026-11-19, Part 02 rule
  inherited). Total 6,700 prose words (Part plan target 6,400; +5%). Core sections
  total 3,350; interview 1,050; Answer Key 700; lab 600.
- Toolchain verdicts re-verified 2026-12-04 against the Next.js docs: `create-next-app`
  flag names match the reference; `project-structure` routing-files table confirmed
  (layout, page, loading, error, not-found, global-error, route, template, default);
  async params / searchParams required in 16 (release notes); `next.config.ts` requires
  `--experimental-next-config-strip-types` (release notes); `proxy.ts` rename
  (release notes) — chapter 3.1 does not name Proxy or middleware (3.8 does);
  `cacheComponents` is opt-in (release notes) — 3.1 does NOT enable it (3.5 turns it
  on).
- Verified behavior the writers will paste: `next build` output counts that never
  vary (Compiled successfully, Generating static pages, Route ...); `tsc` errors
  for sync params / sync page; the warning text for a route-group-without-`<html>`.
  Timings are NOT pasted (Turbopack artifacts vary between machines and runs).

## 2026-12-04 — Part 03 plan (draft, awaiting approval)

Plan: course/plans/part-03.md. Key decisions:

- Part 03 is written after Part 02 (complete 2026-11-26). Server Components need the
  React mental model from Part 02.1-2.7; Server Actions extend Actions from Part 2.8.
  Part 03 cites Part 02 chapters explicitly where it matters; every other cite is at
  chapter level.
- Lab arc lives at acme-orders/web-next/, a fresh Next.js 16 app inside the existing
  package. The two apps (web/ Vite and web-next/ Next.js) share acme-orders/web/src/domain/
  for money, Product and Cart types. A rename or wrapper is allowed in one place
  (web-next/src/acme-shared/) if the writer finds a typecheck collision, and only there.
- Toolchain: Next.js 16.4.6; --experimental-next-config-strip-types for next.config.ts;
  Turbopack as default bundler; Proxy (formerly Middleware) used from 3.8 forward.
  Cache Components (cacheComponents: true, "use cache") used from 3.5 forward.
- Chapter order: 3.1 routing, 3.2 Server/Client boundary, 3.3 layouts + loading + error
  + not-found, 3.4 data fetching + rendering strategies, 3.5 Cache Components, 3.6
  Server Actions, 3.7 Route Handlers + BFF, 3.8 Proxy + auth + multi-tenant, 3.9
  metadata + SEO + i18n + images + fonts, 3.10 performance and Core Web Vitals, 3.11
  deployment + self-hosting + production security.
- Term ownership: each Next.js concept has exactly one owning chapter; React terms
  (component, Suspense, error boundary, Action, useOptimistic, etc.) belong to Part 02
  and are cross-referenced, never redefined.
- Self-hosting only for 3.11 (per author's earlier choice); no Vercel-specific features,
  no edge-runtime tour.
- Word budget 73,000 prose words for 11 chapters (slightly larger than Part 02's 11).
- Versions: Next.js 16.4.6 added to course/versions.md; the relevant Part 02 rows stay
  in place.

## 2026-12-04 — Part 03 plan approved; automatic chapter-plan mode

- The author replied "approve chapter plans automatically" on 2026-12-04. The Part 03
  plan's Status line now reads "approved (2026-12-04)" and `Chapter plans: approved
  automatically (2026-12-04)` is recorded in course/progress.md under Part 03.
- The Part 03 run inherits the "fully automatic mode" decision from 2026-11-18 (Part 02):
  stop rules are the only stops. Review items listed under "Needs author decision" are
  decided by Claude and logged here. Failing checks and unverifiable outputs are fixed
  (or the content removed) before moving on, never skipped.
- Per-chapter word target stays around 6,600 prose words; the 5,500-7,000 cap is a
  ceiling, not a target. The Part 03 plan's 73,000 total is the budget.

## 2026-12-04 — Part 02 leftover: examples/2.1/solutions imports

The Part 02 review flagged that examples/2.1/solutions/ex-order-summary.tsx and
ex-pure.test.tsx still imported money.ts from acme-orders/, breaking the
2026-11-19 rule. The Part 02 review moved them to self-contained files (decisions
2026-11-26 "Part 02 review"). Part 03's lab arc takes the same rule for examples/3.X/:
files under examples/ never import from acme-orders/; lab code under web-next/ may
import web/src/domain/.

## 2026-11-20 — The "helper without `use`" mistake is taught in prose only: eslint-plugin-react-hooks
  is not installed in this repository, so no real lint output can be quoted; the text
  claims only that the linter cannot check call sites of a non-`use` helper.
- Real behavior in React 19.3.1 matched react.dev (no version deviation, no `::: version`
  callout needed).

## 2026-11-20 — Section 2.4.7 choices

- The key-change pattern in useLocalStorageState (state holds `{ key, value }`; when the
  key differs during render, `setState` re-reads the new key) was tested under
  `<StrictMode>` (acme-orders/web/test/render.tsx wraps every render) and works: the
  other key's value is shown and neither key is overwritten. No `key={tenantId}`
  fallback is needed in App.tsx.
- isCartState checks more than the plan's shape list: unique product ids and a single
  currency across lines, because a stored cart breaking either rule would give duplicate
  React keys or make `cartTotals` throw during render. amountMinor must be a safe
  integer (not required non-negative); the server recomputes prices (Part 08).
- The setter keeps the same state object when the new value is `Object.is`-equal, so a
  reducer that returns the same cart (a rejected rule) still lets React skip the update,
  as in Section 2.3.6.
- The failing-setItem test mocks `localStorage.setItem` on the instance with
  `t.mock.method`, not `Storage.prototype`: happy-dom 21.0.4 binds Storage methods onto
  the instance on first access (ClassMethodBinder), so a prototype mock is ignored once
  an earlier test has called `setItem` (observed in a run).
- CartLines' new prop is
  `quantityRef?: (productId: string) => RefCallback<HTMLInputElement>`, as the plan
  suggested; Cart's ref callback returns a cleanup that deletes the Map entry.
- Verified: `flushSync` inside `act` with the hook's updater commits the new line before
  `focus()` (Cart.test.tsx "adding a product moves the focus to its quantity input").

## 2026-11-20 — Section 2.4.8 choices

- Verified (React 19.3.1, happy-dom 21.0.4): an effect with no dependency array that
  sets a new array each time is NOT stopped by React. react-dom logs "Maximum update
  depth exceeded. This can happen when a component calls setState inside useEffect, ..."
  through console.error (a warning, not a thrown error) and keeps rendering; `act` never
  returns. clinic-infinite-loop.tsx therefore has a demo-only brake (no setState after
  1,000 renders) and prints the first warning plus a warning count (19, stable across
  runs). Matches react.dev's troubleshooting advice; no `::: version` note.
- broken/async-effect.tsx is also run: React logs "useEffect must not return anything
  besides a function..." (multi-line; the book filters it with grep, command shown) and
  unmount throws "destroy is not a function". The tsc error is TS2345 (`() =>
  Promise<void>` not assignable to `EffectCallback`).
- The stale interval was already shown with a fake clock in 2.4.3; the clinic uses a
  real 10 ms setInterval (ticks may vary, the stuck n of 1 does not) and cross-references
  2.4.3, to stay new material.
- In `act`, async work started by an effect must be awaited in a separate
  `await act(() => sleep(n))` after the render's act; sleeping inside the same act
  callback runs before the effects (observed; same pattern as race-condition.tsx).
- DevTools: the text claims only that the Components panel shows props and state
  (Section 2.2.7), not that it shows effects or what changed.

## 2026-11-20 — Section 2.4.9 choices

- Exercises follow the plan's six (two per tier); file names in the callouts are short
  (directory named once in the intro) to stay under the 200-word ceiling (185).
- Challenge 2 (FocusGroup) uses a `useRef<FragmentInstance>` object with two effects
  (focus on mount with `[]`; click listener on `[onActivate]`) instead of a ref callback:
  an inline ref callback is re-created every render, so it would refocus and re-attach on
  each render, and useCallback is not taught until later. Probe confirmed focus stays put
  after a re-render. The callout asks for a focusable first child (2.4.5 happy-dom rule).
- Challenge 1 listens on `[state.key]` and assumes `initial` and `isValue` are stable
  (module-level guard, as in the lab); probe confirmed one storage listener per mounted
  hook, moved on key change and removed on unmount.

## 2026-11-20 — Section 2.4.10 choices

- Interview answers are 80-86 words (average 82), the low end of the plan's 80-100, so
  the section fits its 1,050-word ceiling exactly (questions, follow-ups and intro use
  the rest). Answers cite example files and their real outputs; all cited examples and
  the lab hook test were re-run on 2026-11-20 with unchanged output, so no new example
  files were added.
- Follow-up answers recorded in course/plans/chapter-2.4.md use only Chapter 2.4
  material; memoization (Chapter 2.10) and Playwright (Chapter 10.6) appear only as
  forward references.

## 2026-11-20 — Section 2.4.11 quiz

- Nine short-answer questions as planned (same format as 2.3.10), three of them "what
  does this print" with code in examples/2.4/quiz/ (q1-rerun-order.tsx: render, cleanup
  with the old value, setup, and no re-run for an equal dependency; q4-strict-update.tsx:
  Strict Mode doubles setup on mount but not on a dependency change;
  q7-ref-screen.tsx: a ref change shows only after an unrelated state render). Each
  imports `../dom.ts` first; only q4 uses `<StrictMode>`, because it is the point.
- Not quizzed, to stay at 141 prose words (ceiling 150): useLayoutEffect,
  useImperativeHandle and Fragment refs (interview questions 8 and 9 cover them) and the
  lab's localStorage hook (interview question 10). Answers and real output are in the
  chapter plan, "Quiz answer notes".

## 2026-11-20 — Section 2.4.12 choices

- Further reading lists 15 of the plan's candidate pages in 4 bullets (plan limit five),
  all fetched on 2026-11-20; left out to stay within the 200-word ceiling (links count
  as prose words): Learn "Lifecycle of Reactive Effects" and "Referencing Values with
  Refs", reference useLayoutEffect, useImperativeHandle and the common-components page.
  All of those also loaded on 2026-11-20.
- The cheat sheet (examples/2.4/cheat-sheet.tsx) applies the chapter's main rules once
  without `<StrictMode>` and without a Fragment ref, to stay near one page; Strict Mode
  and Fragment refs are named in the summary only, with their own examples in 2.4.2 and
  2.4.5.

## 2026-11-20 — Section 2.4.13 choices

- Solutions are complete files in examples/2.4/solutions/, each importing `../dom.ts`
  first and nothing from acme-orders/; code and output were inserted into the section by
  a script from the files and real runs (Node 26).
- Challenge 1 (ex-storage-sync.ts) lists `initial` and `isValue` in the storage effect's
  dependency array instead of leaving them out with a comment (the plan note said
  "assumed stable"): leaving them out would be the silenced-dependency mistake of
  Section 2.4.3. With the lab's module-level guard and initial value they never change,
  so the listener still moves only on a key change (the test counts one listener).
- Challenge 2 (ex-focus-group.tsx) keeps the 2.4.9 design (two effects on a
  `useRef<FragmentInstance>`; buttons first) and shows the listener's removal by clicking
  a node kept from before the unmount.
- Chapter 2.4 stays "in progress" until its review; "Next:" moves to 2.5.1.

## 2026-11-20 — Chapter 2.4 review

Review: reviews/chapter-2.4.md (fully automatic mode). Status set to complete; prose
6,973 words (was 6,598). All 44 pasted outputs re-run and matched; 50 file blocks match
their files; no code changed.

1. Applied: reflowed the over-long and broken prose lines in 2.4.1 and the new
   paragraphs in 2.4.2, 2.4.4 and 2.4.10.
2. Applied: 2.4.2 glosses "the paint" (the browser drawing the new pixels) at first use.
3. Applied: 2.4.2 Trade-offs adds react.dev's "You Might Not Need an Effect" cases
   (reset by `key`, notify a parent in the handler, effect chains into one handler or
   reducer action).
4. Applied: 2.4.3 names the stale-display gap both race fixes leave (B's heading over
   A's lines until B answers; probed) and its remedies (id check, `key={orderId}`).
5. Applied: 2.4.4 render-time ref read diagnosis explains the intermittent look.
6. Applied: 2.4.4 performance notes `useRef(new Map())` evaluates its argument every
   render; initialize expensive refs once.
7. Applied: 2.4.6 Trade-offs: hook parameters become effect dependencies; pass
   primitives or module-level values.
8. Applied: interview Q1, Q5, Q9, Q10 deepened (answers now 80-94 words).
9. Applied: sections 2.4.2, 2.4.3, 2.4.4, 2.4.6 and 2.4.10 exceed their plan ceilings,
   by design: the ceilings reserved this review's headroom for core steps 7-9 and
   interview depth; the chapter stays under 7,000.
10. Declined: `typeof window` guard in useLocalStorageState (client-only Vite app;
    server rendering is Part 03's concern).
11. Declined: changing the non-abort rethrow in `.catch` (intended "do not swallow"
    lesson; error UI is Chapter 2.6).
12. Declined: removing "tenant context" from 2.4.7 (the plan's Chapter 2.5 forward
    reference).
13. Declined: a runnable example for the stale-display gap (27 words of headroom; probe
    and existing mechanism back the claim).
14. Declined: deepening interview Q2-Q4, Q6-Q8 (complete at 80-84 words; no headroom).

## 2026-11-23 — Chapter 2.5 plan (approved automatically)

Plan: course/plans/chapter-2.5.md. Sections (book/02-react/): 2.5.1 Why this matters,
objectives and prerequisites; 2.5.2 Prop drilling and composition; 2.5.3 Context:
createContext, the provider and use; 2.5.4 Context in practice: provider hooks,
splitting and re-renders; 2.5.5 Compound components; 2.5.6 Render props and
higher-order components; 2.5.7 Guided lab: tenant context and a compound OrderTable;
2.5.8 Common mistakes and debugging clinic; 2.5.9 Exercises; 2.5.10 Interview
questions; 2.5.11 Self-check quiz; 2.5.12 Summary, cheat sheet and further reading;
2.5.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement choices:
  composition is taught with prop drilling (2.5.2), before context, as the first fix;
  the four context terms share 2.5.3; 2.5.4 (provider component + throwing custom hook,
  re-render rules, splitting, stable values without memoization) owns no new Part-plan
  term; render props and HOCs share a brief 2.5.6 with shared steps 7-9.
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. The Part plan's 6,000 target
  is not used; 6,600 is within 10% of it, so not a deviation.
- No deviation from course/plans/part-02.md. Memoizing a context value appears only as
  a forward reference to Chapter 2.10 (no advice, no memo/useMemo/useCallback code).
- Lab additions (additive, decided in automatic mode): `useFormatMoney()` in
  TenantContext.tsx (formats with the tenant's locale and throws a RangeError when an
  amount's currency differs from the tenant's; money.ts unchanged); the `tenantId` and
  `locale` props are removed from Cart, CartLines, ProductList and ProductCard (existing
  tests keep their assertions and wrap UI with a new web/test/tenant.tsx `withTenant`
  helper); web/src/orders/demoOrders.ts (static demo orders, replaced in Chapter 2.6);
  App.tsx gets two module-level demo tenants (USD en-US and JPY ja-JP), a tenant switcher
  in state, products per tenant, and mounts the compound OrderTable (SortHeader, Rows
  with an optional render prop, Empty).
- Verification 2026-11-23: React 19.3.1 exports createContext, use and useContext;
  @types/react 19.3.0 requires createContext's argument and types `<Context value>` as a
  provider; a probe confirmed default values, nested override, `use` after an early
  return, value updates, and that `<Context.Provider>` still works
  (`Ctx.Provider === Ctx`). react.dev createContext and use references and the React 19
  post confirm `<Context>` as a provider since 19, `<Context.Provider>` to be deprecated
  in a future version, and `use(context)` callable conditionally. Unverified items are
  listed in the plan, section 6.

## 2026-11-23 — Section 2.5.2 choices

- examples/2.5/dom.ts was created in 2.5.2, whose render-count example is the chapter's
  first client-rendering example; 2.5.2 names it as the chapter's copy of the Chapter
  2.4 setup module in one clause, and the "import it first" explanation stays in 2.5.3
  as planned.
- 2.5.2 examples use yen amounts (no minor unit, so `amountMinor` is whole yen and
  Intl.NumberFormat formats an integer exactly). The wrong-locale symptom is the
  halfwidth `¥` with `lang="en-US"` instead of `ja-JP`'s fullwidth `￥` (real output,
  Node 26.13.1 ICU); Price renders `lang={locale}` so the locale used is visible.
- boolean-props.tsx demonstrates the contradiction with `showDiscount` and `compact`
  (tax left off) so the output line stays within 90 characters.
- No React 19.3.1 behavior differed from react.dev in this section.

## 2026-11-23 — Section 2.5.3 choices

- legacy-provider.tsx was merged into context-basics.tsx (the plan allows it): the
  example prints `LocaleContext.Provider === LocaleContext` (true) and renders through
  `<LocaleContext.Provider>`.
- What-if (a), provider removed, is shown by context-basics.tsx's "no provider" line
  rather than a separate run.
- use-conditional.tsx: `useContext` after a conditional early return, preceded by a
  `useState`, produces React 19.3.1's real dev warning "React has detected a change in
  the order of Hooks called by WithUseContext" (hook table: `undefined` then
  `useContext`); the value is still read correctly. Quoted as real output.
- createContext() with no argument gives TS2554 "Expected 1 arguments, but got 0."
  under @types/react 19.3.0 (real tsc output; the mistake is kept).
- useContext gets no glossary row; it is named in the use(context) row ("see also").
- tenant-price.tsx divides minor units by the currency's fraction digits from
  `Intl.NumberFormat#resolvedOptions().maximumFractionDigits` (2 for USD, 0 for JPY),
  so one amount in minor units formats correctly for both tenants.
- No React 19.3.1 behavior differed from react.dev in this section.

## 2026-11-23 — Section 2.5.4 choices

- tenant-provider.tsx uses `renderToString` (no state needed): the outside-provider
  error is thrown out of `renderToString` and caught by the example, which prints its
  message; React 19.3.1 printed nothing else.
- context-rerenders.tsx runs three provider components (switching value, object-literal
  value, module-level constant) with `<Middle />` passed as `children`; React 19.3.1
  re-rendered the reader 4/4/1 times after mount and 3 clicks while Middle and the
  non-reader rendered once, matching react.dev.
- split-contexts.tsx serves as both the step-7 broken code (merged "AppContext" with an
  object-literal value) and what-if (b): the merged dispatch-only button re-rendered on
  every add (4), the split one did not (1), confirming that a useReducer dispatch-only
  context reader does not re-render on state changes (plan section 6 item verified).
  A generic `useRequired<T>(context)` hook keeps the readers short. Clicks on an Add
  button replace "typing in one field" from the plan.
- No React 19.3.1 behavior differed from react.dev in this section; no glossary rows
  (the plan defines no terms here).

## 2026-11-23 — Section 2.5.5 choices

- compound-outside-root.tsx was merged into disclosure.tsx (the plan allows it): the
  outside-root error is thrown out of `renderToString` and printed; the same file renders
  two `Disclosure` roots to show separate state.
- StatusFilter's root receives its selection from the parent (`value`, `select`), like a
  controlled input, because the parent filters the orders with it; Disclosure shows the
  root-owns-state form. Options mark the current choice with `disabled` (no ARIA beyond
  `aria-expanded`, per the plan).
- Generic compound components: the writer chose the factory `createSelect<T>()`
  (module-level call, named parts `{ Select, Option }`). examples/2.5/broken/
  generic-select-option.tsx imports it and shows that a static `Select.Option` typed
  `value: unknown` accepts `value={42}` while the factory's Option gives TS2322 (real
  tsc output, one error only on the factory line).
- children-clone.tsx clones only direct children whose type is a part (so the wrapper
  `<div>` gets no unknown DOM props); the wrapped button stays `aria-expanded="false"`
  after a click. react.dev/reference/react/legacy (fetched 2026-11-23) lists `Children`
  and `cloneElement` under "Legacy React APIs" (plan section 6 item verified).
- No React 19.3.1 behavior differed from react.dev in this section.

## 2026-11-23 — Section 2.5.6 choices

- hoc-collision.tsx was merged into with-tenant.tsx (the plan allows it): a preview passes
  `tenant` inside a spread object, which TypeScript 6.0.3 accepts although the HOC's
  props type is `Omit<P, "tenant">`, and the injected tenant (spread last) silently wins
  (real output: acme-us instead of acme-jp).
- hoc-in-render.tsx defines its own short `withTenant` instead of importing
  with-tenant.tsx, because importing would run that file's top-level output. The broken
  page loses the typed note after a parent re-render; the module-level HOC keeps it.
- The HOC injects with `{ ...props, tenant } as P` (one cast; named in the text as a
  reason generic HOC typing is awkward).
- No React 19.3.1 behavior differed from react.dev in this section; no compiler errors
  quoted, so no new file in examples/2.5/broken/.

## 2026-11-23 — Section 2.5.7 choices

- OrderTable's root renders no element (only the provider), so the caller writes the
  `<table>` and `<OrderTable.Empty>` can render a `<p>` outside it (a `<p>` inside a
  `<table>` is invalid HTML). Default row columns: id, customer, placed, status, total.
- Sort toggle: the same column flips asc/desc; a new column starts ascending; default
  placedAt descending (newest first).
- placedAt is a plain ISO date string ("2026-11-20") compared with `localeCompare`, not
  `Temporal.PlainDate.compare`: the book has not taught Temporal yet, and sorting dates of
  one fixed ISO form as text needs no date arithmetic.
- Lab addition beyond the plan's file list: web/src/App.test.tsx and
  `<Cart key={tenant.id}>` in App. Without the key, Cart's first render after a tenant
  switch (before useLocalStorageState re-renders with the new key, Section 2.4.7) still
  holds the old tenant's USD lines and `useFormatMoney` throws "expected an amount in
  JPY, got USD" (real run, App.test.tsx fails). The key gives each tenant a fresh Cart
  (Section 2.2.5). App also has a small `RecentOrders` component so JSX lines stay
  within 90 characters.
- TenantContext.test.tsx and the outside-root OrderTable test use `renderToString`
  (no state needed; a throwing render surfaces as a plain exception for
  `assert.throws`). Test tenant id is "t-1" so the existing storage-key test is unchanged.
- money.ts is unchanged; `formatMoney` is now called only through `useFormatMoney`.

## 2026-11-23 — Section 2.5.8 choices

- Case 1 (two copies of a context) uses two module-level `createContext` calls in one
  file, standing in for two modules; the "created inside a component body" variant from
  the plan is not shown or claimed, because no example ran it.
- Case 2 shows both copy forms the plan names: a `useState` copy (stale forever) and an
  effect that syncs on change (correct only after an extra render with the stale value),
  next to a direct read; the per-render values are logged.
- Case 3: the mutating provider passes the same object to its setter, so React 19.3.1
  skips the update (screen stays en-US); the replacing provider shows ja-JP.
- Declined: the lab's tenant-switch `RangeError` (fixed with `key={tenant.id}`) as a
  clinic case. Section 2.5.7 already explains it with App.test.tsx, the plan limits the
  clinic to new material, and the 350-word ceiling has no room for a fourth case.
- No React 19.3.1 behavior differed from react.dev in this section; no glossary rows.

## 2026-11-23 — Section 2.5.9 choices

- The six exercises are the plan's list, unchanged; file names as planned in
  examples/2.5/solutions/. As in 2.4.9, the section holds no code or output.
- DataTable columns are a mapped union over `keyof T`, so each column's render prop
  receives that key's value type; the solution passes rows as a typed variable because
  an inline literal widened a union field to string in the probe.
- HOC-to-hook keeps both versions in one file (`Before`, `After`) so one test proves
  identical output; tests that need no state use renderToString without dom.ts.
- No glossary rows (no new terms).

## 2026-11-23 — Section 2.5.10 choices

- Interview answers are 80-89 words (average 82), the low end of the plan's 80-100, so
  the section fits its 1,050-word ceiling exactly. Answers cite example files under
  examples/2.5/ and their real outputs (all re-run on 2026-11-23, unchanged); no new
  example files. Lab facts (the `RangeError` currency check, `OrderTable.Rows`) are
  cited in prose only, with no lab code or output.
- Q3 states only the verified Server Components fact ("cannot read context with `use`",
  react.dev use reference), not a broader claim about `useContext`.
- Plan questions 1, 3, 6 and 10 were shortened in wording (same topics) to save words.

## 2026-11-23 — Section 2.5.11 quiz

- Nine short-answer questions as planned (same format as 2.4.11), three of them "what
  does this print" with code in examples/2.5/quiz/ (q1-nearest-provider.tsx: nearest
  provider, nested override, default outside, and a component reading above the
  provider it renders; q3-reader-counts.tsx: reader vs `children` non-reader vs a
  non-reader in the provider's own JSX; q5-literal-value.tsx: object literal vs string
  literal vs state object as the value). Each imports `../dom.ts` first and renders with
  createRoot without `<StrictMode>`.
- Not quizzed, to stay at 127 prose words (ceiling 150): render props (interview
  question 9 covers them) and the lab's currency check. Answers and real output are in
  the chapter plan, "Quiz answer notes".

## 2026-11-23 — Section 2.5.12 choices

- Further reading lists 8 official pages in 3 bullets (plan limit five), each fetched on
  2026-11-23; react.dev "Legacy React APIs" (https://react.dev/reference/react/legacy)
  lists `Children` and `cloneElement` as legacy APIs not recommended for new code, so it
  stands in for separate Children and cloneElement links.
- The cheat sheet (examples/2.5/cheat-sheet.tsx) applies the chapter's rules once
  without `<StrictMode>`; the HOC is shown at module level only, and the lab's
  OrderTable and currency check are named in the summary only.
- No glossary rows (no new terms).

## 2026-11-23 — Section 2.5.13 choices

- Solutions are complete files in examples/2.5/solutions/; client-rendering files
  import `../dom.ts` first, renderToString-only files need none, and none imports from
  acme-orders/. Code and output were inserted into the section by a script from the
  files and real runs (Node 26).
- Independent 1 (ex-split-cart-context.tsx) prints quantity 3 after 3 clicks from 0
  (the plan note said 4); counts match the note (combined bar 4, qty 4; split bar 1,
  qty 4). The real output is quoted.
- Challenge 1 (ex-data-table.test.tsx) keeps its compile-time checks as exported
  `@ts-expect-error` declarations, so typecheck:examples fails if either stops being an
  error. The inline-literal widening from the plan note is not claimed (not re-verified).
- Challenge 2 (ex-hoc-to-hook.tsx) keeps both versions in one file: `withCurrentUser`
  calls `useCurrentUser` during the migration, and one test loop checks `Before` and
  `After` against the same HTML.
- Chapter 2.5 stays "in progress" until its review; "Next:" moves to 2.6.1.

## 2026-11-23 — Chapter 2.5 review

Findings and details: reviews/chapter-2.5.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,975 prose words (was 6,504).

- Applied: 2.5.4 opening no longer claims 2.5.1 described a null crash.
- Applied: 2.5.1 "US amounts" corrected to "yen totals in US format".
- Applied: two over-long prose lines and two broken wraps reflowed (2.5.3, 2.5.4, 2.5.5).
- Applied: lab `key={tenant.id}` paragraph states the mechanism precisely (hook returns
  the old cart for the rest of the render; the yen formatter throws); probe confirmed.
- Applied: compound components, render prop and HOC bold at definition.
- Applied: 2.5.2 third mistake (optional drilled prop; make it required) and
  composition-only-when-the-owner-has-the-data trade-off.
- Applied: 2.5.3 real-app diagnosis and context's hidden-dependency trade-off.
- Applied: 2.5.4 actions-object caveat to the dispatch split; cost of splitting.
- Applied: 2.5.5 implicit root/part contract trade-off; 2.5.6 combined-pattern cost.
- Applied: interview Q2, Q4, Q6, Q8, Q10 deepened (answers 81-99 words).
- Applied: seven section ceilings exceeded by the review's planned headroom use.
- Declined: broken/ file for the required-prop error (not quoted; no headroom).
- Declined: separate example for the actions-object claim (same mechanism as `Literal`).
- Declined: render-props quiz question (interview Q9 and Challenge 1 cover it).
- Declined: other interview answers and the clinic left as they are (already complete).

## 2026-11-23 — Chapter 2.6 plan (approved automatically)

Plan: course/plans/chapter-2.6.md. Sections (book/02-react/): 2.6.1 Why this matters,
objectives and prerequisites; 2.6.2 Server state vs client state; 2.6.3 TanStack Query:
the query client, useQuery and query keys; 2.6.4 The cache lifecycle: staleTime, gcTime
and invalidation; 2.6.5 Mutations and optimistic updates; 2.6.6 Request waterfalls and
prefetching; 2.6.7 Guided lab: a fake API, product and order queries, placing an order;
2.6.8 Common mistakes and debugging clinic; 2.6.9 Exercises; 2.6.10 Interview
questions; 2.6.11 Self-check quiz; 2.6.12 Summary, cheat sheet and further reading;
2.6.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement choices:
  server vs client state with the effect-fetching failure (2.6.2); TanStack Query,
  query key and deduplication share 2.6.3; staleTime, gcTime and client cache
  invalidation share 2.6.4; mutation and optimistic update share 2.6.5; request
  waterfall and prefetching share 2.6.6. Extra API glossary rows: QueryClient,
  useQuery (2.6.3), useMutation (2.6.5).
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. The Part plan's 6,800 target
  is not used; 6,600 is within 10% of it, so not a deviation.
- No deviation from course/plans/part-02.md. Suspense only as "a query can also suspend
  a component; Chapter 2.7" (no useSuspenseQuery); useOptimistic only as a Chapter 2.8
  forward reference.
- Install plan: @tanstack/react-query 5.108.0, exact pin (`npm install -E`). Root
  devDependencies in Section 2.6.3 (first section whose examples import it);
  acme-orders dependencies in Section 2.6.7 (the lab, first acme-orders code that
  imports it). Both commands and their real output are shown in those sections.
- Examples: examples/2.6/fake-api.ts is the chapter's own in-process fake API (latency,
  call counter, failNext, AbortSignal), independent of the lab's fake server. Examples
  use `retry: false` unless retries are the point and end with `queryClient.clear()`.
- Lab additions (additive, decided in automatic mode): web/src/api/ApiContext.tsx
  (ApiProvider + useApi, for test injection), web/src/orders/RecentOrders.tsx (moved
  from App.tsx; reads the orders query and feeds OrderTable), web/test/query.tsx
  (test QueryClient with retries off, `withQuery` wrapper); demoOrders.ts deleted and
  App's product data moved into the fake server seed; ProductList and Cart drop the
  `products` prop; Cart gains a "Place order" button using the mutation; OrderTable
  marks the optimistic order row "Saving..."; the fake server recomputes order totals
  from its own prices; client.ts validates responses with type guards (no Zod yet).
- Verification 2026-11-23: npm lists 5.108.0 (published 2026-11-17; latest 5.108.4,
  pin kept, versions.md row under 30 days old). TanStack v5 docs (important defaults,
  useQuery, useMutation, QueryClient, optimistic updates, prefetching, request
  waterfalls, query keys, invalidation, caching, testing; URLs in the plan, section 6)
  confirm staleTime 0, gcTime 5 minutes, query retry 3 on the client (0 on the
  server), mutation retry 0, `retry: false` for tests, prefix-matching invalidation,
  and the cancel/snapshot/rollback/invalidate pattern. Found: in 5.108.0
  `prefetchQuery`, `fetchQuery` and `ensureQueryData` are deprecated in favour of
  `queryClient.query(options)` (typings and prefetching guide), so 2.6.6 teaches
  `query(...).catch(...)` with a version note; mutation callbacks take a trailing
  `context` with `client`. A throwaway probe (5.108.0, React 19.3.1, happy-dom 21.0.4)
  confirmed one request for two simultaneous readers, gcTime 300000, invalidation
  refetch, `query()` not retrying, and the mutation callback arguments. Unverified
  items are listed in the plan, section 6.


## 2026-11-23 — Section 2.6.2: fake API shape and glossary rows

- examples/2.6/fake-api.ts (used as is by later sections): `createFakeApi({ latencyMs?,
  failures? })` (defaults 50 ms, 0) returns an object with `getProducts(tenantId,
  signal?)`, `getOrders(tenantId, signal?)`, `getOrder(tenantId, id, signal?)`,
  `placeOrder(tenantId, { customer, productId, quantity }, signal?)` (the server computes
  `totalMinor` from its own price; new ids A-1003, A-1004, ... per API instance),
  `latencyMs` (mutable, so a later example can change the delay between calls), `log`
  (one entry per call in start order, for example "getOrders acme-us"), `calls` (getter,
  `log.length`) and `failNext(n)` (the next n calls reject with
  `Error("fake API: <call> failed")` after the delay; a failed placeOrder writes
  nothing). An aborted signal rejects with `signal.reason`; data is returned through
  `structuredClone`. Seed: tenants "acme-us" (products mug 1200, lamp 4500; orders
  A-1001 Ada, A-1002 Linus) and "acme-jp" (product tea; order J-2001 Yuki). Types
  exported: Product, Order (id, customer, productId, quantity, totalMinor, status
  "placed" | "shipped"), OrderInput, FakeApiOptions, FakeApi. Each example creates its
  own instance, so seed data starts fresh.
- examples/2.6/dom.ts copied from examples/2.5/dom.ts (header updated to Chapter 2.6).
- Glossary: two rows, "client state" and "server state".
- The plan's what-if variations (a third reader; stale after a write) are shown in the
  same run as the motivating example (effect-fetch-duplicates.tsx) to fit the 550-word
  ceiling. In copy-into-state.tsx each check waits in two act() calls: with one, the
  rerender after the write (and so the refetch it triggers) was observed only after
  that act() ended, and the list was still old when printed.


## 2026-11-23 — Section 2.6.3: install and verified behavior

- Installed @tanstack/react-query 5.108.0 in the repository root devDependencies with
  `npm install -E -D @tanstack/react-query@5.108.0` (added 3 packages; npm also printed
  install-script warnings for the already installed esbuild and fsevents, shown as is).
  acme-orders/ is untouched until Section 2.6.7. versions.md row re-checked: pin kept.
- Verified by runs (5.108.0, React 19.3.1, happy-dom 21.0.4): two readers of one key
  mounted together make one request; when the key changes while the old key's request
  is in flight and the query function used `signal`, the old request is aborted
  (logged "aborted: acme-jp") and only the new key's data is shown. Default query retry
  is 3 inside the examples: query-core decides "server" once, at load, from
  `typeof window === "undefined"`, and dom.ts registers happy-dom first; with
  `retryDelay: 0` a failing query made 4 calls (default delay doubles from 1 s, per the
  query-core retryer source). tsc error for unnarrowed `data` is TS18048.
- `queryClient.clear()` at the end of each example: a probe without it still exited
  promptly in this setup (cleanup() unregisters happy-dom), so the text says only that
  clear() drops cached entries and their garbage-collection timers, not that the
  process would hang.
- `status` "loading" renamed "pending" (and isLoading to isPending) in v5, checked on
  the v5 migration guide; given as a version note.
- The plan's what-if variations are merged into the examples to fit the 700-word
  ceiling: (a) two readers in order-queries.tsx, (b) the missing tenant in
  key-missing-tenant.tsx (also the mistake), (c) and (d) in query-error.tsx.


## 2026-11-23 — Section 2.6.4: examples merged and verified behavior

- Verified by runs (5.108.0, React 19.3.1, happy-dom 21.0.4): with staleTime 0 a
  remount shows cached data as success/fetching and refetches, and
  `focusManager.setFocused(false)` then `(true)` refetches again (focus refetch is
  demonstrable in happy-dom, so stale-time.tsx includes it; no separate
  focus-refetch.tsx); with staleTime 30_000 neither refetches. An inactive entry with
  gcTime 100 is gone after 200 ms (remount starts from pending); with the default it is
  still cached. `invalidateQueries` with `exact: true` on `["tenants", "acme-us"]`
  matches no entry; the prefix refetches both active acme-us entries and not acme-jp.
  After `act(() => placeOrder())` a second `act()` is needed before the screen shows
  the refetched list (same observation as 2.6.2).
- The plan's invalidate-prefix.tsx is merged into invalidate-orders.tsx (realistic
  example plus the exact-vs-prefix what-if) to fit the 600-word ceiling.
- `staleTime: 'static'` is not taught: the 5.108.0 typings say static queries are never
  refetched by refetchQueries (so not by invalidation), but it was not run; only
  `Infinity` is named.
- `cacheTime` renamed `gcTime` in v5 checked on the v5 migration guide (fetched
  2026-11-23); given as a version note.



## 2026-11-23 — Section 2.6.5: examples merged and verified behavior

- Verified by runs (5.108.0, React 19.3.1, happy-dom 21.0.4): two clicks 5 ms apart
  with a 20 ms write both run (placeOrder 2) unless the button is disabled while
  pending (placeOrder 1). Two clicks in back-to-back act() calls with no delay both ran
  even with the guard: the mutation's pending state reaches React only after a timer
  tick (TanStack's notify scheduler), so the example waits 5 ms between clicks and the
  text calls it a fast double click. double-submit.tsx is merged into mutation-basic.tsx.
- A failing optimistic mutation shows the rolled-back list while still `pending`, and
  turns `error` only after the invalidation returned from onSettled settles.
- Without cancelQueries, a background refetch started before the write (40 ms vs an
  80 ms write, via the fake API's mutable latencyMs) erased the optimistic row until
  the invalidation refetch; with cancelQueries first the row stays.
- In-place `old.push(row); return old` in setQueryData reproduces: cache 3 orders,
  screen 2 (useQuery notifies only when a tracked result property changes by reference;
  checked in query-core queryObserver.js), so mutate-in-place.tsx is included.
- The plan's "note list" smallest example uses the existing fake API's placeOrder and
  orders list instead (fake-api.ts is used as is; it has no notes).
- Version note states only what 5.108.0 has (trailing `context` with `client`,
  `onMutateResult`); no claim about the version that introduced it.

## 2026-11-23 — Section 2.6.6: examples and verified behavior

- The scenario's customer, lines and shipment are modelled with the unchanged fake API
  (fake-api.ts used as is): order A-1002 (getOrder), products (getProducts) and the
  order list as the customer's history (getOrders). The dependent query reads the
  newest order's id from getOrders, then getOrder.
- Verified by runs (5.108.0, React 19.3.1, happy-dom 21.0.4; 100 ms latency, times
  rounded to 50 ms, identical across 3 runs): nested page starts at 0/100/200 ms and
  shows at 300 ms; hoisted starts all at 0 and shows at 100 ms; inside one
  `act(() => sleep(400))` nested children mounted and fetched without extra act calls.
  `enabled: false` detail renders pending/idle, then fetches at 100 ms. Hover prefetch
  via `queryClient.query(...).catch(() => {})` (React onMouseEnter fired by a bubbling
  "mouseover" in happy-dom): staleTime 0 shows data on first render and refetches (2
  requests), staleTime 30_000 makes 1 request. A spinner early return delays an
  independent child's query by one round trip.
- prefetch-stale-time.tsx merged into prefetch-on-hover.tsx (the plan allows it); the
  mistake lives in early-return.tsx. The deprecation of prefetchQuery, fetchQuery and
  ensureQueryData is given as a version note (typings checked in
  hydration-Bwo9mbMU.d.ts).

## 2026-11-24 — Section 2.6.7: lab choices

- Fake server: `createFakeServer({ seed?, latencyMs = 0, failureRate = 0, random,
  today })` returns `{ fetch, failNext, requests }`. Seed per tenant (`TenantSeed`:
  orderPrefix, nextOrderNumber, products, orders; `demoSeed` holds the former App.tsx
  products and demoOrders.ts orders, so new ids continue at A-1004 and J-2003). POST
  body is `{ lines: [{ productId, quantity }] }`; the server prices lines from its own
  catalog with `cartTotals` at 825 bps; the customer of a placed order is the fixed
  "Counter sale" (the cart has no customer field). placedAt is the UTC date
  (`toISOString().slice(0, 10)`), injectable as `today` for tests.
- client.ts throws `ApiError(status, message)` for non-2xx and `TypeError` for a
  response that fails the type guards. `OrderInput` lives in client.ts; the server
  imports it as a type only.
- Optimistic marker: `Order.optimistic?: true` (not `pending`, which is a status);
  the row shows "Saving..." in the id cell with `aria-busy`. Mutation variables carry
  `estimatedTotal` (the cart's total) for the optimistic row only; it is not sent.
- staleTime: products 5 minutes, orders 10 seconds. main.tsx: latency 400 ms,
  failureRate 0.1 (queries retry 3 times, so read errors are rare; place-order errors
  are visible since mutations do not retry).
- Test helpers in web/test/query.tsx (imports dom.ts first): `createTestQueryClient`
  (retry false for queries and mutations), `withQuery(ui, { fetch?, client? })`,
  `waitFor(done, maxTicks = 50)` (counts setTimeout(0) ticks inside act, no wall-clock
  waits), `holdWrites(fetch)` (holds POSTs until `release()`; needed because with
  latency 0 a whole mutation, including the invalidation refetch, completed inside one
  `act(click)`, so the pending state was not observable otherwise).
- Observed (real runs): under the test `render`'s StrictMode, the first query request is
  aborted by the simulated unmount (signal consumed), so a fresh page logs two GETs;
  three readers log the same two as one reader. Tests assert relative to that and the
  text explains it. Full suite ran 6 times: 57/57 each time.

## 2026-11-24 — Section 2.6.8: clinic cases and verified behavior

- Cases follow the chapter plan (QueryClient in render, default retries in a test, a
  function in a key, debugging method). Double submit in the same tick (2.6.5 note) is
  not a case: it was observed only with back-to-back act() calls and 2.6.5 already
  covers double submit; the plan does not list it.
- Verified by runs (5.108.0, React 19.3.1, happy-dom 21.0.4): a QueryClient created in
  the component body does not make an already mounted reader refetch (useBaseQuery
  keeps the observer, bound to the first client, in useState), so the example shows the
  real symptom instead: a reader mounted after the parent re-render starts
  pending/fetching in the new empty cache (2 calls vs 1 with a module-level client;
  staleTime 30_000 so the fixed drawer makes no background refetch). Default retries:
  error after 7 s (rounded), 4 calls, still pending at 1 s; retry: false 0 s, 1 call
  (identical across 2 runs; under 10 s, so the real time is shown). A function in a key
  hashes to `null` (hashKey uses JSON.stringify with a plain-object replacer, checked in
  query-core utils.js), so two readers collide; Map/class instances and per-render
  Dates were not run and are not claimed.

## 2026-11-24 — Section 2.6.9: exercise solution files

- Independent 1, Challenge 1 and Challenge 2 need endpoints fake-api.ts lacks (ship an
  order, notes, customer/lines/shipment), so their solutions define a tiny in-file fake
  server instead of changing fake-api.ts (the plan allows copying a small fake API).
  Guided 1, Guided 2 and Independent 2 import `../fake-api.ts`.


## 2026-11-24 — Section 2.6.10 choices

- Interview answers are 80-82 words (average 80), the low end of the plan's 80-100, so
  the section fits its 1,050-word ceiling (1,045). Answers cite example files under
  examples/2.6/ with outputs re-run on 2026-11-24 (unchanged); no new example files.
  Lab facts (`withQuery`, the "Saving..." row, StrictMode's two GETs) are cited in prose
  only.
- Plan questions 1, 3, 5, 6 and 9 were shortened in wording (same topics) to save words.
- Follow-up 7 relies on mutation `scope` (5.108.0 typings: same `scope.id` runs
  serially); the overlapping-rollback race in Q7 is stated as reasoning from the
  snapshot pattern, not shown by a run.

## 2026-11-24 — Section 2.6.11 choices

- Quiz code files: q1-readers.tsx adds a third reader with another tenant (two acme-us
  readers plus one acme-jp: 2 calls) so the question also tests that the key decides
  sharing; q5-prefix.tsx uses a list key, a detail key under it and a products key,
  invalidating ["tenants", "acme-us", "orders"], so the prefix rule is tested one
  level deeper than invalidate-orders.tsx. Each was run three times with identical
  output. 130 prose words (ceiling 150).

## 2026-11-24 — Section 2.6.12 choices

- Further reading lists the plan's 11 TanStack Query v5 pages (8 guides, 3 references)
  in 5 bullets, each fetched on 2026-11-24; the prefetching guide's current title is
  "Prefetching & Router Integration", used as the link text. No react.dev link (the
  chapter's React APIs were covered in earlier chapters' reading).
- The cheat sheet (examples/2.6/cheat-sheet.tsx) applies the chapter's rules once
  without `<StrictMode>`; the call log drops the tenant (one tenant) to keep output
  lines under 90 characters. The lab's fake server is named in the summary only.
- No glossary rows (no new terms).

## 2026-11-24 — Section 2.6.13 choices

- ex-waterfall-fix.tsx rounds times down (Math.floor) to 50 ms instead of to the
  nearest 50: raw times sit 3-27 ms above each 50 ms step (for example 476 ms), so
  nearest rounding flipped between runs; rounding down is stable (3 runs identical).
  Nested shows at 450 ms (plan note's probe said 500 with nearest rounding).
- ex-mark-shipped.tsx and ex-optimistic-note.tsx use small in-file servers (fake-api.ts
  has no ship or notes endpoint), as the 2.6.9 notes planned; the other solutions
  import ../fake-api.ts. Test outputs include node:test durations, which vary per run.
- Prose kept to 734 words so the chapter ends at 6,482, under the 6,550 limit set to
  leave review headroom. No glossary rows.

## 2026-11-24 — Chapter 2.6 review

Findings and details: reviews/chapter-2.6.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,914 prose words (was 6,482). All 41 output commands
re-run twice and matched; 51 file-titled blocks identical to their files.

- Applied: open item a (double submit in one task) confirmed by
  examples/2.6/double-submit.tsx (2 orders with `disabled={isPending}`, 1 with a ref
  guard; notifyManager delivers `isPending` on a zero-delay timer); added to 2.6.5.
- Applied: open item b (interview Q7 overlapping rollback) proved by
  examples/2.6/optimistic-overlap.tsx; added to 2.6.5 as a third mistake; Q7 cites it.
- Applied: follow-up 7 corrected; the run showed `scope.id` does not prevent the erase
  (onMutate runs at once) and per-row rollback needs the last-pending-only refetch
  (`isMutating({ mutationKey }) > 1` skips it).
- Applied: Q8, quiz answer 8 and follow-up 8 add the ref guard; summary adds both rules.
- Applied: 2.6.8 "seven mistakes" -> "nine mistakes".
- Applied: lab wording on a client created in render (new empty cache, Section 2.6.8)
  and one sentence on the whole-snapshot rollback assumption.
- Applied: step 7-9 depth in 2.6.2, 2.6.3, 2.6.4 (focus refetch opinion) and 2.6.6.
- Applied: seven section ceilings exceeded by the review's planned headroom use.
- Declined: ref guard and per-row rollback in the lab (one order per cart, button
  disabled; Chapter 2.8 rebuilds checkout).
- Declined: cheat-sheet.tsx change (its one-mutation rules remain correct).
- Declined: idempotency-key example (Part 07; fake API has no such parameter).
- Declined: deepening other interview answers and the clinic (complete; no headroom).

## 2026-11-24 — Chapter 2.7 plan (approved automatically)

Plan: course/plans/chapter-2.7.md. Sections (book/02-react/): 2.7.1 Why this matters,
objectives and prerequisites; 2.7.2 Suspense and use: suspending and fallbacks; 2.7.3
Error boundaries and suspense queries; 2.7.4 Transitions and concurrent rendering;
2.7.5 Deferred values with useDeferredValue; 2.7.6 Code splitting with lazy, and
Activity; 2.7.7 View transitions: ViewTransition and addTransitionType; 2.7.8 Guided
lab: order history with Suspense, error boundaries and deferred search; 2.7.9 Common
mistakes and debugging clinic; 2.7.10 Exercises; 2.7.11 Interview questions; 2.7.12
Self-check quiz; 2.7.13 Summary, cheat sheet and further reading; 2.7.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections); six instead of five is
  a placement choice within the default ("one section per core concept"), because the
  chapter owns ten term groups. Placement: Suspense, fallback, suspending and
  use(promise) share 2.7.2; error boundary shares 2.7.3 with useSuspenseQuery and
  QueryErrorResetBoundary (extra API glossary rows); transition, startTransition,
  useTransition, concurrent rendering and tearing (term only, no demo; Chapter 2.9 shows
  it) share 2.7.4; lazy and Activity share 2.7.6; ViewTransition and addTransitionType
  share a brief 2.7.7 with merged steps 7-9.
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. The Part plan's 6,800 target
  is not used; 6,600 is within 10% of it, so not a deviation.
- No deviation from course/plans/part-02.md. Actions only named with Chapter 2.8;
  useDeferredValue's CPU case (needs memo) only named with Chapter 2.10; tearing fix
  (useSyncExternalStore) only named with Chapter 2.9. ViewTransition animations get no
  pasted output (Part plan section 5): the text says how to see them in
  `npm run dev:web`; the headless example shows only the committed DOM.
- Examples: examples/2.7/dom.ts and fake-api.ts copied from 2.6 (fake API may gain one
  search call), examples/2.7/promise-cache.ts (teaching promise cache for `use`),
  examples/2.7/error-boundary.tsx (shared class boundary). Solutions in
  examples/2.7/solutions/, compiler errors from examples/2.7/broken/. No installs.
- Lab additions (additive, decided in automatic mode): fake server `GET .../orders?q=`
  and `GET .../orders/:orderId`; client `getOrder` and search; queries
  `orderSearchQuery`/`orderQuery` with keys under `queryKeys.orders(tenantId)` (empty
  search uses that exact key so the optimistic row still shows);
  web/src/orders/OrderDetails.tsx (lazy, useSuspenseQuery, inside ViewTransition, with
  CSS including prefers-reduced-motion); the history boundary keyed by tenant id so a
  tenant switch shows a fallback, never the old tenant's orders; App renders
  OrderHistory in place of RecentOrders, and RecentOrders.tsx is deleted.
- Verification 2026-11-24: react.dev blog React 19.3 (ViewTransition "in 19.3 it's
  stable"; addTransitionType new; transitions render independently; useDeferredValue
  stuck-value fix) and the references for Suspense, use, useTransition,
  startTransition, useDeferredValue, lazy, Activity, ViewTransition, addTransitionType
  and Component (URLs in the plan, section 6). Error boundaries: react.dev says "There
  is currently no way to write an Error Boundary as a function component"; react 19.3.1
  exports no error-boundary component or hook (checked the export list), so the
  chapter writes a class. @types/react 19.3.0 index.d.ts (stable, not canary) types
  ViewTransition, addTransitionType and Activity (`mode`, `name`); SuspenseProps has no
  `defer` (experimental, not taught). TanStack Query 5.108.0 typings and source:
  useSuspenseQuery drops enabled/throwOnError/placeholderData, `data` always defined,
  throws only without cached data, clamps staleTime/gcTime to >= 1000 ms, cancellation
  does not work, serial suspension in one component; QueryErrorResetBoundary `reset`
  needed for retry (retryOnMount off until reset). A throwaway probe (deleted)
  confirmed fallback then content under act, transitions keeping old UI with
  isPending, plain updates hiding old content with `display: none !important`, a class
  boundary catching a rejected `use`, lazy, Activity state kept with effects cleaned up,
  ViewTransition committing without animation in happy-dom, the useDeferredValue
  two-render log, and useSuspenseQuery error, reset and transition key change.
  Unverified items are listed in the plan, section 6.

## 2026-11-24 — Section 2.7.1 choices

- Prerequisite glosses shortened to fit the 350-word ceiling: 2.1.6 is cited as "pure
  rendering" (Strict Mode not named) and Chapter 1.6 as "promises" (microtasks not
  named); the section numbers are those in the chapter plan. The "testing suspending
  components headlessly" objective points to 2.7.8 (the lab's tests), the only place
  the plan puts suspense tests as a step.

## 2026-11-24 — Section 2.7.2 choices

- examples/2.7/fake-api.ts = examples/2.6/fake-api.ts plus
  `searchOrders(tenantId, text, signal?)`: case-insensitive match of `text` against
  `"<id> <customer>"`, logged as `searchOrders <tenant> "<text>"`. Later sections use it
  as is.
- examples/2.7/promise-cache.ts exports `cached<T>(key, load): Promise<T>` (one promise
  per string key; `load` called once per key; rejections stay cached) and
  `clearCache()`.
- promise-in-render.tsx runs without `act` (sets `IS_REACT_ACT_ENVIRONMENT` to false):
  inside `act`, the uncached-promise component stopped after 3 renders and 3 calls
  (probe, not quoted), while without `act` React kept retrying (a new request every
  ~50 ms) as an app would. Without `act` the fixed component still showed its fallback
  at 200 ms and the data at 400 ms although the data arrived at 50 ms; the text
  attributes this to reveal throttling (react.dev Suspense, one reveal per 300 ms). Render/call counts vary by about one per run; the text says so.
- React 19.3.1 printed no "suspended by an uncached promise" warning in that run: the
  development warning in react-dom fires only when a component is replayed within one
  render attempt with a different promise (trackUsedThenable), which this example does
  not trigger. The text states only that no warning was printed.
- `use` inside try/catch reproduced headlessly: added examples/2.7/use-in-try-catch.tsx
  (not in the plan's example list); its output is the caught "Suspense Exception"
  message plus React's console.error, captured with `2>&1 | fold -s -w 90`.
- Reveal throttling is stated only through the no-`act` run; `act` flushed the nested
  reveals 100 ms apart in nested-boundaries.tsx, so no timing claim is made there.
- React DevTools Suspense inspection not named (not verified); the diagnosis uses the
  Network panel and a render log. examples/2.7/broken/ not created yet (no compiler
  error in 2.7.2).


## 2026-11-24 — Section 2.7.3 choices

- examples/2.7/error-boundary.tsx (shared by later 2.7 examples and solutions): class
  `ErrorBoundary` with props `fallback: (error: Error, reset: () => void) => ReactNode`,
  optional `onReset` (called before clearing the error; used for TanStack Query's
  `reset`), optional `onError(error, info)` called from `componentDidCatch`, and
  `children`; state `{ error: Error | null }`; non-Error thrown values are wrapped in an
  Error. Resetting from outside uses a `key` on the boundary (no `resetKeys` prop).
- render-error.tsx runs without `act` (`IS_REACT_ACT_ENVIRONMENT` false, sleeps instead):
  inside `act`, React 19.3.1 rethrew the uncaught render error into the script (the
  `onUncaughtError` root option was not called), which is not what an app sees. Without
  `act`, `onUncaughtError` and `onCaughtError` logged one line each and the uncaught case
  left the container empty.
- Console output of caught errors: suspense-query.tsx and handler-error.tsx replace
  React's default report with one line via `onCaughtError` (said in the text);
  root-boundary-only.tsx keeps the default report and the book quotes the real
  "The above error occurred in the <OrderDrawer> component." line, filtered with
  `2>&1 | grep -E '^(root|per|The)'` (stack lines omitted).
- Handler errors: React 19.3.1 calls `reportError` for a throwing event listener
  (react-dom executeDispatch -> reportGlobalError, checked in the development build);
  handler-error.tsx captures it with a window "error" listener that calls
  `preventDefault()` so happy-dom does not print the stack.
- What-if a (Try again without QueryErrorResetBoundary's reset) lives in
  suspense-query.tsx: observed error again, no new request (calls 1). So clinic case 3
  in 2.7.9 uses the plan's replacement (a boundary without a reset key that stays in
  error after the tenant changes; fix `key={tenant.id}`).
- Broken file: examples/2.7/broken/boundary-state.tsx (state typed `{ error: Error }`
  initialised with null: TS2322), with examples/2.7/broken/tsconfig.json copied from
  2.6/broken.

## 2026-11-24 — Section 2.7.4 choices

- Examples: tabs-transition.tsx (smallest), tenant-transition.tsx (realistic: a filter
  change in a transition keeps old rows; `<Suspense key={tenantId}>` shows the fallback
  even inside a transition, which is what-if c), interrupted-render.tsx (what-if a),
  timeout-in-transition.tsx (what-if b), transition-input.tsx (mistake). Section prose
  was generated from a template that inserts files and real runs.
- Interrupted render shown headlessly: interrupted-render.tsx runs without `act`
  (`IS_REACT_ACT_ENVIRONMENT` false) with 40 rows of 2 ms CPU work and a real DOM click
  dispatched from a 10 ms timer. Output: a few rows rendered for the transition, the
  click render committed with the old filter, then the transition restarted from row 0
  and committed. The number of rows before the click varied between runs (5 or 6
  observed); the text says so and does not state a number. A probe (deleted, not
  quoted) showed that a state update made directly in a timer callback did not
  interrupt the transition, so the example uses a click; the book makes no claim about
  timer-update priority.
- transition-input.tsx reproduced the controlled-input symptom without `act`: two
  keystrokes before the transition renders left the field "" after each and finally "i"
  (the "l" lost); the fix (urgent field state, transition for results) kept "li".
- Version note: the React 19.3 changelog (fetched 2026-11-24) says transitions render
  independently instead of being entangled into one render, while the react.dev
  useTransition caveats (fetched the same day) still say ongoing transitions are
  batched. The section states both and does not demonstrate either.
- React DevTools Profiler priority labels not named (not verified); diagnosis uses a
  render log. The after-`await` caveat is prose only (Chapter 2.8 owns Actions).

## 2026-11-24 — Section 2.7.5 choices

- Examples: deferred-log.tsx (smallest; what-if b), deferred-search.tsx (realistic;
  what-ifs a and c), deferred-object.tsx (mistake: 3 unrelated clicks gave 6 renders
  with `useDeferredValue({ text })`, 3 with the primitive). Section prose was generated
  from a template that inserts files and real runs.
- What-if c (two quick keystrokes) wraps each keystroke in its own `act` with a 10 ms
  sleep. With both keystrokes inside one `act`, React rendered only the last value and
  requested only "li" (act defers the background render to the end of its scope),
  which is not what a browser does between keystrokes; that variant is not quoted.
  With one `act` per keystroke the requests were "", "l", "li", stable over 3 runs.
- deferred-search.tsx prints the result region as text (opacity, children, "(hidden)"
  for React's `display: none`) so output lines stay under 90 characters.
- The 19.3 stuck-value fix is stated as the changelog words only; not reproduced.


## 2026-11-24 — Section 2.7.6 choices

- Examples: lazy-basic.tsx (smallest; what-if a), activity-tabs.tsx (realistic;
  what-if b), lazy-in-component.tsx (mistake). Loaders stand in for `import()` with
  `sleep(50)` and a module-shaped `{ default: Component }`. Section prose was generated
  from a template that inserts files and real runs.
- Verified by a run: a rejected lazy loader stays cached in React 19.3.1. Resetting the
  error boundary rethrew the same error with no new loader call (loads 1); only a new
  `lazy(...)` called the loader again and rendered.
- Real behavior differs from react.dev's lazy troubleshooting ("This will cause all
  state to be reset on re-renders"): with `lazy` declared inside a component, React
  19.3.1 kept the child's state (`notes 2` survived two parent re-renders). The
  reconciler (react-dom-client development build, reconcileChildFibers: a new lazy
  element whose `resolveLazy(elementType) === current.type` reuses the fiber) keeps the
  mounted component when the new lazy resolves to the same component, as `import()` of
  one module does. Observed symptom instead: the content hidden behind the fallback and
  one more loader call per parent render. Taught with a `::: version` note.
- Activity pre-rendering verified: with Orders hidden at first render, its `use`
  request started before the tab was shown (requests: 1) and the tab showed data at
  once; under conditional rendering it showed the fallback.
- Glossary: added a "code splitting" row (plan allowed it); "bundle" and "chunk" are
  glossed inline only. The video caveat names "an effect cleanup" only (react.dev uses
  a layout effect, not yet taught).

## 2026-11-24 — Section 2.7.7 choices

- Example: view-transition.tsx (single runnable file; smallest example, realistic flow
  and the wrapper-`<div>` mistake). Output stable over 3 runs. Section prose was
  generated from a template that inserts files and real runs.
- Verified in react-dom 19.3.1 (react-dom-client.development.js, `startViewTransition`):
  React calls `ownerDocument.startViewTransition({ update, types })` inside try/catch;
  when the call throws (happy-dom has no such method), React applies the mutation and
  layout work directly, so the update commits unanimated. No load-time feature
  detection: a method assigned after react-dom loaded was called.
- To show headlessly which updates reach the API, the example installs a recording
  stand-in for `document.startViewTransition` (runs `update()`, returns resolved
  `ready`/`finished`/`updateCallbackDone`) plus a `document.fonts` stub, because
  React's update callback reads `document.fonts.status` and happy-dom has no
  `document.fonts` (without it the callback threw and the run stopped). Real output:
  transition opens/closes called the API with types `open`/`close`, and during
  `update()` the panel carried `view-transition-name: _t_1_; view-transition-class:
  slide-in;`; a plain setState and a ViewTransition below a `<div>` made no call. The
  text calls it a stand-in; no animation output is claimed.
- Browser support from MDN (fetched 2026-11-24, Document.startViewTransition() page
  data): Baseline "low" (newly available) since 2025-10-14. The View Transition API
  overview page has no single Baseline status. Only the Baseline wording is stated; no
  support table.
- view-transition.css saved under examples/2.7/ (not run) instead of the lab CSS file,
  so the 2.7.8 writer still chooses the lab's CSS location; it uses the
  `::view-transition-new(.slide-in)` class form from react.dev and a
  `prefers-reduced-motion` block.
- Glossary: two rows (ViewTransition; addTransitionType). Steps 7-9 merged into one
  `###` as the plan allows. Budget: 300 of 300 prose words.

## 2026-11-24 — Section 2.7.8: lab choices

- ErrorBoundary (web/src/ui/ErrorBoundary.tsx) = examples/2.7/error-boundary.tsx plus a
  default `onError` that calls `console.error(error, info.componentStack)`. Tests silence
  React's caught-error report and the default log with `t.mock.method(console, "error")`
  (restored by node:test after each test).
- Fake server: `GET .../orders?q=` (case-insensitive substring of `"<id> <customer>"`,
  empty = all) and `GET .../orders/:orderId` (404 when missing; any other method or
  resource with an id is 404). The path is parsed with `new URL(path, base)`; the
  `requests` log keeps the full path with the query string.
- Client: separate `searchOrders(tenantId, text, signal?)` (text via URLSearchParams)
  and `getOrder(tenantId, orderId, signal?)` (id via encodeURIComponent).
- Queries: keys `queryKeys.orderSearch(tenantId, text)` =
  `[...orders, "search", text]` and `queryKeys.order(tenantId, orderId)` =
  `[...orders, "detail", orderId]`; `orderSearchQuery` uses exactly
  `queryKeys.orders(tenantId)` and `getOrders` for empty text; hooks `useOrderSearch`
  and `useOrder` (useSuspenseQuery). `useOrders` kept (now unused by components).
- OrderHistory: the details boundary is mounted before any order is open, so opening
  one in `startTransition` keeps the table and shows "Opening order..." instead of a
  fallback; the selection stores its tenant id and is hidden under another tenant.
  OrderDetails is wrapped in `<ViewTransition key={orderId} enter="slide-in"
  exit="slide-out">`; no addTransitionType in the lab.
- CSS: web/src/orders/order-details.css (2.7.7's rules minus the `close` type rule),
  linked from web/index.html. Importing it from main.tsx failed `tsc -p web`
  (TS2882, no declarations for a side-effect import), so main.tsx stays unchanged.
- Tests hold every request (local `holdRequests` in OrderHistory.test.tsx) instead of
  relying on latency: with the zero-latency fake server, data could arrive before
  `act` returned, so a fallback was not reliably observable.
- Deviation from the plan: App.test.tsx is unchanged. It still passes because the
  history's fallback uses the `loading` class its wait checks; the tenant-switch
  fallback is asserted deterministically in OrderHistory.test.tsx instead (an added
  App.test assertion on the fallback failed because the data had already arrived).
- Real runs: npm test 67/67 six times; typecheck passes; build:web emits a separate
  `OrderDetails-*.js` chunk and an index CSS file.

## 2026-11-24 — Section 2.7.9: clinic cases and verified behavior

- Cases: boundary inside the component that suspends/throws
  (examples/2.7/clinic-boundary-inside.tsx), two useSuspenseQuery calls in one component
  (clinic-suspense-waterfall.tsx), and, because 2.7.3's suspense-query.tsx already shows
  Try again without QueryErrorResetBoundary's reset, the plan's replacement case 3: a
  boundary without a key that stays in error after the tenant changes
  (clinic-reset-key.tsx; fix `key={tenantId}`, as the lab's `Boundaries key`).
- Waterfall timing: with one long `act(() => sleep(150))` the second request started at
  150 ms (act held React's retry until the scope ended), which is not what a browser
  does; the example steps `act(() => sleep(10))` 30 times, so the second request starts
  at 100 ms (rounded down to 50 ms; identical over 3 runs). Screen times are the total of
  the sleeps; the text says so.
- Caught errors are reduced to one line with `onCaughtError` (said in the code comment).
- Debugging method: promise identity is checked with `Object.is(last, promise)` logged in
  render with a module-level debug variable, not in an effect or ref (a suspended render
  never commits; refs are not read in render, Section 2.4.4). React DevTools is not
  named (not verified, as in 2.7.2).

## 2026-11-24 — Section 2.7.10: exercises

- Six exercises follow the plan list unchanged. Solution designs (probed, then deleted)
  are recorded in course/plans/chapter-2.7.md "Exercise solution notes". Try again uses
  QueryErrorResetBoundary's reset; the lazy retry keeps the lazy component in state and
  replaces it in the boundary's `onReset`; the dashboard switches tenants with an urgent
  update and a keyed boundary, and filters with a transition.

## 2026-11-24 — Section 2.7.11 choices

- Interview answers are 80-83 words (average 82), the low end of the plan's 80-100, so
  the section fits its 1,050-word ceiling exactly (1,050). The plan's ten questions keep
  their topics; questions 2, 4 and 10 are shortened in wording to save words, and the
  intro line is shorter than 2.6.10's.
- No new example files: answers cite examples/2.7/ files, re-run on 2026-11-24 with
  outputs matching the book. promise-in-render.tsx's counts vary per run (5/9 in the
  book, 6/10 on this run), so Q2 states the growth without numbers.
- Q7 (tearing) and follow-up 7 (context cannot tear) are reasoning from the 2.7.4
  definition, not shown by a run, as the plan allows (term only; fix in Chapter 2.9).

## 2026-11-24 — Section 2.7.12 quiz

- Nine questions (plan count), three "what does this print" files in examples/2.7/quiz/
  that vary the chapter's examples instead of repeating them: q1-nested.tsx reverses
  nested-boundaries.tsx (slow outer sibling, fast nested list) so the question tests
  that a nested boundary cannot reveal inside a suspended parent; q3-heading.tsx adds a
  heading outside the boundary so plain update vs transition also tests that a
  transition holds parts that do not suspend; q5-deferred.tsx combines initialValue
  with one typed update. Each was run three times with identical output.
- Not quizzed, to stay at 146 prose words (ceiling 150): tearing and concurrent
  rendering purity (interview Q6-Q7 cover them). Answer notes in the chapter plan.

## 2026-11-24 — Section 2.7.13 cheat sheet

- examples/2.7/cheat-sheet.tsx waits with one `act` per network step when a transition
  suspends twice (the lazy chunk, then the order query): a probe with a single
  `act(() => sleep(150))` left "Opening order..." on screen, because act renders the
  retry after the chunk only when the act call ends. The comment in the file says so;
  this is a test-environment detail, not app behavior. Probes were temporary copies,
  deleted and not quoted.

## 2026-11-24 — Section 2.7.14 answer key

- Solutions follow the plan's exercise solution notes. ex-deferred-search.tsx exports
  `OrderSearch({ api })` (always deferred, unlike the chapter example's `defer` switch);
  ex-lazy-retry.tsx keeps the lazy component in state (`useState(() => lazy(load))`)
  and replaces it in the boundary's `onReset` with the updater form, because the lazy
  component is itself a function; ex-orders-dashboard.tsx switches tenants with an
  urgent update and `<Suspense key={tenantId}>`, filters in a transition, and uses
  `useSuspenseQueries` (no transition suspends more than once, so one `act` per wait).
  Caught errors are reduced to one line with `onCaughtError`.
- The node:test output is pasted through
  `sed -E 's/ \([0-9.]+ms\)$//; /duration_ms/d'` so only output identical over runs is
  shown; the text says durations vary. Every other solution and quiz file printed
  identical output over 3 runs.
- Prose 766 words (budget 700-770), chapter total 6,593 (ceiling 6,600). Chapter 2.7
  stays "in progress" until its review; Next is 2.8.1.

## 2026-11-24 — Chapter 2.7 review

Findings and details: reviews/chapter-2.7.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,857 prose words (was 6,593). All 36 node/tsc output
commands re-run twice after the fixes and matched; lab commands matched after
normalizing durations, hashes and sizes; 48 file-titled blocks identical to their files.

- Applied: promise-in-render.tsx prints only run-stable facts (calls "several" and
  still growing vs 1); counts varied 6-14 per run. Text in 2.7.2 updated.
- Applied: lazy inside a component. react.dev's lazy Troubleshooting does say state
  resets; React 19.3.1 keeps state when the new lazy resolves to the mounted component
  (react-dom `resolveLazy(elementType) === current.type`), resets it when the loader
  yields a new component. lazy-in-component.tsx gained a "new wrapper" drawer
  (`notes 0`); 2.7.6 version note and diagnosis rewritten; the docs' rule kept.
- Applied: lab CSS. web/tsconfig.json `"types": ["node", "vite/client"]` (vite.dev
  Client Types, Vite 8); OrderDetails.tsx imports order-details.css; index.html link
  removed; web/test/dom.ts registers a `registerHooks` load hook returning an empty
  module for `.css` (Node cannot load CSS). build:web emits OrderDetails CSS beside its
  chunk. Lab text and outputs updated.
- Applied: interrupted-render.tsx prints "fewer than 40 rows" instead of a run-varying
  count; 2.7.4 text updated.
- Applied: depth in steps 7-9: 2.7.4 CPU-throttling diagnosis, 2.7.5 testing (hold the
  response), 2.7.2 trade-off (effect fetching does not suspend), 2.7.3 (log every
  catch).
- Applied: 2.7.9 paragraphs re-wrapped; 2.7.8 notes that test line order varies.
- Declined: changing interview Q9 / quiz answer 7 (still true; Q9 at 100 words, Answer
  Key at its ceiling).
- Declined: a Strict Mode variant of lazy-in-component.tsx (same result in a probe; the
  book makes no Strict Mode claim).
- Declined: updating Chapter 2.1.7's index.html/tsconfig blocks (they show 2.1's state).

## 2026-11-24 — Chapter 2.8 plan (approved automatically)

Plan: course/plans/chapter-2.8.md. Sections (book/02-react/): 2.8.1 Why this matters,
objectives and prerequisites; 2.8.2 Actions and the form action prop; 2.8.3
useActionState: results, errors and pending state; 2.8.4 useFormStatus and progressive
enhancement; 2.8.5 Optimistic UI with useOptimistic; 2.8.6 Schema validation with Zod
and Standard Schema; 2.8.7 Guided lab: a validated checkout form with optimistic
feedback; 2.8.8 Common mistakes and debugging clinic; 2.8.9 Exercises; 2.8.10 Interview
questions; 2.8.11 Self-check quiz; 2.8.12 Summary, cheat sheet and further reading;
2.8.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement: Action,
  form action prop, formAction, automatic reset and requestFormReset share 2.8.2;
  useFormStatus and progressive enhancement share 2.8.4; schema validation in forms
  and Standard Schema (two glossary rows) share 2.8.6.
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. Part plan target 6,500;
  6,600 is within 10%, so not a deviation.
- No deviation from course/plans/part-02.md. Server Actions/"use server": Chapter 3.6
  forward reference only, no code (`permalink` named once). Zod basics: one-paragraph
  refresher with "see Chapter 1.12". Error accessibility: Chapter 2.11 (labels only).
  Controlled/uncontrolled cited from 2.3.5 and extended. useOptimistic is compared with
  Section 2.6.5's cache and variables ways without re-teaching them; the 2.6 double-
  submit ref guard is cited and applied to form Actions (clinic case 1, lab).
- Standard Schema types: zod 4.6.7 declares StandardSchemaV1 but does not export it
  publicly, so examples/2.8/standard-schema.ts and the lab's web/src/checkout/
  validate.ts copy the consumer subset of the spec (allowed by standardschema.dev) as
  plain types; @standard-schema/spec is not installed.
- Install plan (exact pins): zod 4.6.7 (no dependencies). Section 2.8.6: root
  devDependencies, `npm install -E -D zod@4.6.7`; Section 2.8.7: acme-orders
  dependencies, `npm install -E zod@4.6.7` from acme-orders/. 2.8.6 updates the Zod row
  in course/versions.md.
- Lab additions (additive, decided in automatic mode): web/src/checkout/validate.ts;
  OrderInput and PlaceOrderVariables gain the customer; the fake server validates the
  customer fields with the shared checkoutSchema and stores the customer; Cart.tsx
  renders CheckoutForm in place of its "Place order" button (Cart's place-order tests
  move or adapt); CheckoutForm calls usePlaceOrder().mutateAsync inside its
  useActionState action, so the shared cache's optimistic row stays alongside the
  form's useOptimistic summary.
- Verification 2026-11-24: react.dev useActionState (3-value return with isPending,
  permalink, queued calls, must run in an Action/transition), useOptimistic,
  useFormStatus, `<form>` (function action in a transition; reset also after a returned
  validation error; formAction; submitter in FormData), requestFormReset, and the 19.3
  changelog (onReset after automatic reset, `submitter` in submit events, "action
  state" error wording, form-status reset fix); URLs in the plan, section 6. Typings in
  @types/react(-dom) 19.3.0 match. npm: zod 4.6.7 exists (2026-10-12, latest),
  @standard-schema/spec latest 1.1.0 (2025-12-15, defines StandardJSONSchemaV1). The
  zod 4.6.7 tarball implements StandardSchemaV1 and StandardJSONSchemaV1 (`"~standard"`
  keys validate, vendor "zod", version 1, jsonSchema; validate returns issues with
  path). A throwaway probe (deleted) confirmed requestSubmit/click submit, FormData with
  the submitter, isPending, useFormStatus pending/data, automatic reset of uncontrolled
  fields (also after a returned error) with onReset firing for a client action,
  controlled fields kept, two same-task submissions queued and run in order,
  useOptimistic revert on a thrown error, and the outside-transition warnings for
  setOptimistic and dispatchAction. Unverified items are listed in the plan, section 6.

## 2026-11-24 — Section 2.8.2 choices

- examples/2.8/fake-api.ts adds one call, `addNote(tenantId, { orderId, text, draft },
  signal?)` (notes stored per tenant; unknown order rejects; log entry
  `addNote <tenant> <order> note|draft "<text>"`), for the realistic note form. Later
  sections use the file as is.
- missing-name.tsx kept as its own file (not merged into note-form.tsx). One extra
  example, manual-reset.tsx (onSubmit + startTransition + requestFormReset), added to
  show requestFormReset with real output. Glossary row added for requestFormReset.
- Verified 2026-11-24 (React 19.3.1, happy-dom 21.0.4): the synthetic `onSubmit` event's
  `e.submitter` is set at run time (19.3); `onReset` fires after the automatic reset of
  a client function action; requestFormReset inside an async transition leaves the field
  untouched during the Action and resets it when the Action ends; a thrown async action
  reaches the error boundary and the (removed) input keeps its text.
- `form.submit()` headlessly: the committed `action` attribute is React's
  `javascript:throw new Error('A React form was unexpectedly submitted...')` guard;
  happy-dom does not run `javascript:` URLs, so the action never runs and nothing is
  thrown. The section shows the attribute and the action count, and states the browser
  behavior (the guard's error in the console) without claiming a headless symptom.
- Headless submission notes: `button.click()` submits only when the form is attached to
  the document (a detached container did not submit); `form.requestSubmit()` with no
  argument failed in happy-dom ("The specified element is not owned by this form
  element", reported as a window error), so examples pass the button:
  `form.requestSubmit(button)`. Async actions are awaited inside `act` with a `sleep`
  longer than the fake API's latency.
- The outside-transition requestFormReset warning is cited from react.dev, not run.

## 2026-11-24 — Section 2.8.3 choices

- Examples as planned: quantity-action.tsx, order-action.tsx (what-ifs a and b),
  dispatch-outside.tsx (what-if c), reset-loses-input.tsx (mistake). No compiler-error
  example was needed (no examples/2.8/broken/ file yet). The "previous.status guard"
  mistake has no file of its own: the prose cites order-action.tsx's (a) output, where
  the second queued call receives `placed A-1004` (state holds only returned values).
- Verified 2026-11-24 (React 19.3.1, happy-dom 21.0.4): a changed `defaultValue` alone
  refills an uncontrolled field after the automatic reset (an invalid attempt kept "A"
  and "0"); no `key` is needed. Two `button.click()` calls in one task queue two
  reducer-action calls even with `disabled={isPending}` (two orders placed). A thrown
  error in the reducer action reaches the boundary and the queued second call never
  runs (one fake API call, not two). `dispatchAction` from a plain click handler logs
  react.dev's quoted development error (real output) and `isPending` stays false; the
  state still updates.
- react.dev useActionState reference re-fetched: signature, queuing, error/cancel,
  Strict Mode, stable identity, permalink, AbortController pitfall, the
  outside-transition message (matches the run). React 19 blog (2024-12-05): "React.
  useActionState was previously called ReactDOM.useFormState in the Canary releases,
  but we've renamed it and deprecated useFormState." React 19.3 changelog #35790
  ("form state" -> "action state" in error messages). @types/react 19.3.0 overloads
  match `useActionState<OrderState, FormData>`.


## 2026-11-24 — Section 2.8.4 choices

- Examples as planned (submit-button.tsx with what-if a, pending-summary.tsx,
  onsubmit-status.tsx, server-form-html.tsx) plus one extra, form-replay.tsx, so the
  pre-hydration replay claim rests on a real run, not on reading react-dom's source.
  No compiler-error example was needed.
- react.dev useFormStatus reference fetched 2026-11-24: `pending` is true for an Action
  or "a Transition from onSubmit"; caveats (parent form only; not the form rendered in
  the same component); no mention of progressive enhancement or versions.
  @types/react-dom 19.3.0: `FormStatusPending | FormStatusNotPending` (method typed
  `string`, not "get" | "post").
- Verified 2026-11-24 (React 19.3.1, happy-dom 21.0.4): `pending` true and `data` set
  for an onSubmit + startTransition submission, and the field is not reset; a hook in
  the form's own component never re-renders on submit; only status readers re-render.
- renderToString (react-dom/server 19.3.1): a URL action prints the URL; a function
  action prints `action="javascript:throw new Error('React form unexpectedly
  submitted.')"` (server wording; the client DOM guard seen in 2.8.2 reads "A React form
  was unexpectedly submitted...") plus an inline script that queues submissions in
  `document.$$reactFormReplay` (form, submitter, FormData). Running that script in
  happy-dom, clicking before hydrateRoot, then hydrating ran the action (react-dom's
  client replays the queue; not documented on react.dev, so the section calls it
  19.3.1 internals in a version note). Browser behavior with JavaScript disabled is not
  claimed beyond "nothing reaches a server" (the action has no URL).

## 2026-11-24 — Section 2.8.5 choices

- Examples as planned: optimistic-like.tsx (what-if b), optimistic-notes.tsx (what-if
  c), optimistic-outside.tsx (what-if a), optimistic-vanish.tsx (mistake). No
  compiler-error example was needed. Each ran three times with identical output.
- react.dev useOptimistic reference re-fetched 2026-11-24: signature, value/updater/
  reducer, setter inside an Action (Action props need no startTransition), same-render
  convergence, thrown error ends the transition and shows `value`, reducer re-run when
  `value` changes while pending, updater sees only the transition-start state. The
  page quotes the warning as "...outside a Transition or Action..."; react 19.3.1
  prints it lower-case ("outside a transition or action. To fix, move the update to an
  action, or wrap with startTransition."). The section quotes the real output and
  notes the case difference in a version note.
- Verified 2026-11-24 (React 19.3.1, happy-dom 21.0.4), answering the plan's open
  items: real state set after an `await` inside a form Action without its own
  startTransition is committed early, and the still-pending optimistic updater is
  re-applied on the new base (render `likes 11, shown 12`, then `11, 11`); wrapped in
  startTransition it converges in one render (`likes 11, shown 11`). The reducer form
  re-ran when the base list changed from an urgent update while pending (colleague's
  note appeared under the pending note). Never updating the real state makes the
  optimistic item vanish at the Action's end (`shown [Gift wrap, Fragile]` then
  `[Gift wrap]`).
- The realistic example keeps notes in useState and uses useActionState only for the
  error message, so the after-await caveat is visible; failure is returned as state.

## 2026-11-24 — Section 2.8.6 choices

- Installed zod 4.6.7 exactly in the root devDependencies (`npm install -E -D
  zod@4.6.7`); package.json and package-lock.json committed. npm 2026-11-24 still lists
  4.6.7 as latest. The book shows the install output through `grep -v audited` (that
  line carries a varying duration) and `fold -s -w 90`; the npm `install-scripts`
  warning names esbuild and fsevents, not Zod. versions.md Zod row updated.
- Standard Schema: zod 4.6.7 declares `StandardSchemaV1` in v4/core/standard-schema.d.ts
  (namespace form, path segments `PropertyKey | { key }`) and exports it from no public
  entry point (package exports checked). examples/2.8/standard-schema.ts copies the
  consumer subset as plain interfaces (no namespace). Verified: `validateForm(
  checkoutSchema, formData)` with `schema: StandardSchemaV1<unknown, T>` passes
  `npm run typecheck:examples`, so a Zod 4.6.7 schema is assignable to the copy.
  standardschema.dev (fetched 2026-11-24) allows copying and lists no implementers or
  consumers on its page, so no other library (Valibot, ArkType, form libraries) is
  named.
- Verified with saved examples (Zod 4.6.7, happy-dom 21.0.4): an empty optional field
  sends `""`, and `z.email().optional()` rejects it ("Invalid email address"); chosen
  fix `z.email().or(z.literal(""))`; `z.string().trim().max(100)` accepts `""` for the
  note. `z.coerce.number()` turns `""` into 0, caught by `min(1)`. `z.number()` on a
  FormData value: "Invalid input: expected number, received string". An async
  `.refine` makes `"~standard".validate` return a Promise and `safeParse` throw
  "Encountered Promise during synchronous parse. Use .parseAsync() instead."
- happy-dom 21.0.4 enforces constraint validation: `required` and `type="email"` block
  `requestSubmit(button)` (and click), so the action does not run until the field is
  valid. Extra example constraint-layer.tsx records this (not in the plan's list).
  `form.requestSubmit()` without a submitter made React's FormData construction throw
  in happy-dom ("The specified element is not owned by this form element"); examples
  pass the button, as the plan's toolchain rule says.
- zod.dev: `z.formatError` is deprecated in the docs (error-formatting page), but the
  4.6.7 typings carry no @deprecated tag on it; `ZodString.email()` is tagged
  "@deprecated Use `z.email()` instead". zod.dev's pages fetched name no zod/mini size;
  the section only says zod/mini is smaller and defers measuring to Chapter 2.10.
- Examples: the plan's parse-formdata is .ts (no JSX). The schema unit test is
  described in one sentence, not shown (budget).


## 2026-11-24 — Section 2.8.7: lab choices

- zod 4.6.7 installed exactly in acme-orders dependencies (`npm install -E zod@4.6.7`
  from acme-orders/); package.json and package-lock.json committed. Shown through
  `grep -v audited | fold -s -w 90` (the dropped line carries a duration).
- Schema: customer `z.string().trim().min(2).max(80)`, `z.email()` (required), note
  `z.string().trim().max(200)` (empty string accepted, as decided in 2.8.6). No number
  fields, so no coercion in the lab schema.
- OrderInput = CheckoutInput & { lines }: the POST body carries customer, email and
  note. The fake server checks them with checkoutSchema after the lines/product checks
  (so the existing 400 tests keep their messages) and answers 400 `{ error: <first
  issue message> }`; no field errors in the body. It stores only the trimmed customer
  (Order has no e-mail or note field); COUNTER_CUSTOMER removed. Existing tests send
  the fields: the pricing test expects "Kiln Studio"; queries.test sends "Counter sale"
  so its assertions are unchanged; client.test passes the three fields.
- Double submit: verified with the lab's own test. A ref guard inside the action
  cannot work, because useActionState queues the second call and runs it after the
  first settled (when the ref is already reset); react-dom 19.3.1 skips the function
  action when the submit event was default-prevented (checked in
  react-dom-client.development.js, extractEvents for form actions), so CheckoutForm's
  `onSubmit` guard calls preventDefault while a submission is in flight and `finally`
  resets it. With the preventDefault line disabled the double-click test failed with two
  POSTs; with it, one. The 2.8.8 clinic case 1 can cite this.
- setOptimistic called after `await validateForm(...)` inside the useActionState action
  worked without startTransition and printed no warning (React 19.3.1, happy-dom
  21.0.4); the lab calls it plainly. onPlaced (the cart's setState) is wrapped in
  startTransition, per Section 2.8.5's verified early commit of unwrapped updates after
  an await; tests pass either way, so the same-commit claim rests on 2.8.5.
- CheckoutForm stays mounted with an empty cart (`estimatedTotal: Money | null`; no form
  when null) so "Order <id> placed." stays visible after the cart clears. Cart wraps it
  in an ErrorBoundary ("Checkout is unavailable. Reload the page.") for rethrown errors.
  No HTML constraint attributes, so every message comes from the schema.
- test/query.tsx holdWrites gains `held()` (POSTs waiting): holdWrites holds before the
  fake server logs a request, so tests cannot wait on `server.requests`.
- Cart.test.tsx: the two place-order tests are replaced by one wiring test; the failure
  case moved to CheckoutForm.test.tsx. Suite: 75 tests (67 - 2 + 10), six runs, all
  pass; build:web main chunk 356.47 kB (was 275.23 kB).

## 2026-11-24 — Section 2.8.8: clinic cases and verified behavior

- Case 1 (double submit): examples/2.8/clinic-double-submit.tsx compares a
  useFormStatus-disabled button alone, a ref guard inside the useActionState action,
  and the lab's onSubmit ref guard with preventDefault (React 19.3.1, happy-dom 21.0.4).
  Two `button.click()` calls in one task: two placeOrder calls, two, and one. The
  in-action guard fails because the queued second call starts after the first call's
  `finally` reset the ref (both calls log `ref false`). The queued previous state was
  already ruled out in Section 2.8.3. The lab keeps the onSubmit guard. A version note
  says the skipped action of a prevented submit is shown on react-dom 19.3.1 (source
  check in Section 2.8.7), with no react.dev sentence claimed.
- Case 2: the plan's after-await case is already shown in Section 2.8.5
  (optimistic-like.tsx), so the plan's replacement is used: an action that catches every
  error (clinic-catch-all.tsx). A TypeError after a successful placeOrder shows "Try
  again." while A-1003 exists on the server; catching only `ApiError` (a class local to
  the example, wrapping fake API rejections) sends the TypeError to the boundary.
  examples/2.8 has no shared error boundary, so the example defines a small class
  Boundary (as order-action.tsx does); onCaughtError reduces the report to one line.
- Case 3: clinic-error-keys.tsx uses checkout-schema.ts; messages keyed by issue index
  put the e-mail message next to the customer field once the name is valid; keyed by
  `issue.path.join(".")` they stay put.
- All three examples ran three times with identical output. React DevTools is not named
  (not verified). acme-orders/ unchanged.

## 2026-11-24 — Section 2.8.9: exercise choices

- Challenge 1 (ex-optimistic-ship.tsx) uses a local `shipOrder(id)` in the solution file
  (sleep 50, fails for A-1002) because fake-api.ts has no shipping call and later
  sections use it as is; initial orders come from `api.getOrders`.
- The address schema exercise keeps `z.coerce.number()` on an empty field (gives 0 and
  passes `min(0)`) as a test case, so the Answer Key can explain the pitfall.

## 2026-11-24 — Section 2.8.10 choices

- The plan's ten questions are used as written, with shorter wording to fit the 1,050
  ceiling (first draft 1,132 words; questions, follow-ups and answers trimmed to 80-84
  words each, 1,050 total). Answers cite example files only; no new examples.
- Trust boundary stated in Q4, Q9 and Q10: client checks and disabled buttons are UX;
  the server re-validates and authorizes (Part 08) and deduplicates with an idempotency
  key (Part 07), both as forward references.
- Re-running the cited examples found that 2.8.5's optimistic-outside.tsx command line
  lacks `2>&1 | fold -s -w 90` although its output shows the stderr warning folded;
  not changed here (one section per session), recorded for the chapter review.

## 2026-11-24 — Section 2.8.11 quiz

- Nine questions (plan count), three "what does this print" files in examples/2.8/quiz/
  that vary the chapter's examples: q1-reset.tsx puts a controlled and an uncontrolled
  field in one form; q3-queue.tsx changes the field between two clicks in one task, so
  it also tests that FormData is captured at submit; q5-optimistic.tsx uses the
  value form of useOptimistic with a caught failure, so the revert and the error land
  in one render. Each was run three times with identical output.
- Quiz containers are appended to `document.body`: a first run with detached
  containers ran no Action on `button.click()` (output not quoted; files fixed).
- Not quizzed, to stay at 149 prose words (ceiling 150): requestFormReset, returned vs
  thrown errors and the double-submit guard (interview Q1, Q4, Q10 cover them). No
  glossary rows (no new terms). Answer notes in the chapter plan.

## 2026-11-24 — Section 2.8.12 summary and cheat sheet

- examples/2.8/cheat-sheet.tsx applies the chapter's rules in one checkout form, close
  to the lab's CheckoutForm but importing only examples/2.8 files: a local `ApiError`
  class stands in for the lab client's, and the "server" re-validates with
  `checkoutSchema.safeParse` and turns a fake-API failure into an `ApiError`. Three
  runs: invalid, double click (one placeOrder call) and failNext(1); identical output.
- Further reading: 15 pages in 5 bullets, all fetched 2026-11-24. react.dev's
  startTransition page names its parameter "action" but does not present Actions as a
  concept, so it is listed beside `<form>` and requestFormReset without that claim.
  MDN pages added: FormData, requestSubmit() (Section 2.8.2's fix) and the Progressive
  enhancement glossary entry (Section 2.8.4).

## 2026-11-24 — Section 2.8.13 Answer Key

- Solutions live in examples/2.8/solutions/ and import only ../dom.ts, ../fake-api.ts
  and ../standard-schema.ts; ex-standard-validate.ts is written out in full (it is the
  exercise) rather than re-exporting validate-form.ts.
- ex-optimistic-ship.tsx uses one `shipped(list, id)` function as both the useOptimistic
  reducer and the real state update, which keeps code lines within 90 characters.
- Test output is shown through `sed -E 's/ \([0-9.]+ms\)$//; /duration_ms/d'` (as in
  2.7.14), since per-test and total durations vary per run.
- Prose 732 words; chapter total 6,581, leaving 19 words of headroom under the 6,600
  plan target for the chapter review.

## 2026-11-24 — Chapter 2.8 review

Findings and details: reviews/chapter-2.8.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,972 prose words (was 6,581). All 38 node/tsc output
commands re-run twice after the fixes and matched; the two npm install commands and the
three lab commands re-run and matched (test names and order identical, durations
aside); 47 file-titled blocks identical to their files, 8 excerpts found in their files.

- Applied (tracked a): 2.8.2's form.submit() diagnosis now rests on fetched sources:
  MDN submit() (no submit event, no constraint validation), MDN javascript: URLs (a
  browser executes the script on navigation, form `action` included) and MDN
  requestSubmit(). No browser console message is claimed; the text says happy-dom shows
  only the attribute. submit() and javascript: URLs added to Further reading.
- Applied (tracked b): optimistic-outside.tsx command gains `2>&1 | fold -s -w 90`;
  re-run three times, output identical to the pasted lines.
- Applied: react.dev's `<form>` page (fetched today) states that React runs the action
  after onSubmit unless onSubmit calls preventDefault(). Taught in 2.8.2; 2.8.7 cites
  it; 2.8.8's version note now names react.dev instead of the source check.
- Applied: trailing spaces left by `fold -s` removed from pasted output (rule of
  2026-11-19); four .ts solution blocks in 2.8.13 tagged `ts`, not `tsx`; 2.8.5's
  127-character prose line re-wrapped and its diagnosis made concrete.
- Applied (depth, steps 7-9): 2.8.2 trade-off (URL action with GET for search) and
  security (hidden orderId is editable; server authorizes); 2.8.3 trade-off
  (useTransition when no result must persist); 2.8.4 full debugging walkthrough for the
  same-component mistake and the replay's FormData captured at the click; 2.8.5
  debugging steps for both mistakes and a trade-off on server-reshaped values; 2.8.6
  "not a security boundary" stated outright, async-rule cost, shipped rules.
- Declined: changing interview answers (all at 80-84 words with mechanism, file and
  limit; the section is at its 1,050 ceiling and the chapter at 6,972).
- Declined: shortening 2.8.12's Further reading list (26% list lines): it is not a
  teaching section, and the links are the sources cited in the text.
- Declined: rewording Standard Schema's "as the spec allows": standardschema.dev says
  implementers may copy the code block; copying the consumer types is the same code.
- Applied: 2.8.5 stated "an updater sees only the state from the transition's start"
  as fact, while its own run (`likes 11, shown 12`) re-applied an updater to a new
  base. react.dev (re-fetched) does say it; the sentence is now attributed to react.dev
  as its reason to prefer a reducer, and notes the run's re-application.

## 2026-11-25 — Chapter 2.9 plan (approved automatically)

Plan: course/plans/chapter-2.9.md. Sections (book/02-react/): 2.9.1 Why this matters,
objectives and prerequisites; 2.9.2 Where client state lives: colocation and the URL;
2.9.3 External stores and useSyncExternalStore; 2.9.4 Zustand: stores, selectors and
useShallow; 2.9.5 Persisted and scoped stores; 2.9.6 Redux Toolkit, react-redux and
Immer; 2.9.7 Guided lab: the cart and preferences in Zustand stores; 2.9.8 Common
mistakes and debugging clinic; 2.9.9 Exercises; 2.9.10 Interview questions; 2.9.11
Self-check quiz; 2.9.12 Summary, cheat sheet and further reading; 2.9.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections). Placement: state
  colocation and URL as state share 2.9.2; external store, useSyncExternalStore,
  selector and the first real tearing demo (term cross-referenced to Section 2.7.4)
  share 2.9.3; Zustand gets 2.9.4; persist middleware and per-tenant scoped stores get
  2.9.5 (no new Part-plan term); Redux Toolkit and Immer share 2.9.6 (comparison only).
- Budget 6,600 prose words, section budgets as ceilings: core 3,000, interview 1,050
  (10 questions, 80-100-word answers), Answer Key 700-770. Part plan target 6,200;
  6,600 is within 10%, so not a deviation.
- No deviation from course/plans/part-02.md. Memoization (memo, useMemo, useCallback,
  Reselect createSelector) is Chapter 2.10 only; react-redux's "memoized" warning is
  quoted as output with a forward reference. Server data stays in TanStack Query.
  Immer is reached through `createNextState` from @reduxjs/toolkit; `immer` and
  `use-sync-external-store` are never imported directly (transitive dependencies only).
- examples/2.9/dom.ts registers happy-dom with `url: "https://acme.test/"` (needed for
  `history.pushState`/`location`); otherwise a copy of examples/2.8/dom.ts. No fake API.
- Install plan (exact pins, `-E`): Section 2.9.4 `npm install -E -D zustand@5.1.0`
  (root); Section 2.9.6 `npm install -E -D @reduxjs/toolkit@2.14.0 react-redux@9.3.1`
  (root only, comparison examples); Section 2.9.7 `npm install -E zustand@5.1.0` from
  acme-orders/ (dependencies). 2.9.4 and 2.9.6 update the versions.md rows.
- Lab additions (additive, decided in automatic mode): web/src/store/storage.ts
  (`safeLocalStorage`, because a throwing `setItem` escapes from a persist action),
  CartStoreProvider.tsx (one store per tenant in `useState`, passed by context, keyed by
  tenant id in App), preferencesStore.ts + test (global, device-wide `compactLines` and
  `showTaxBreakdown`), cart/CartBadge.tsx in App's header. The cart store's `dispatch`
  runs `cartReducer` (the pure core); persist key `acme-orders:cart:<tenantId>:v2`
  (persist's `{ state, version }` envelope), `partialize` to lines, `merge` guarded by
  `isCartState`; v1 carts are not migrated (dev data; Challenge 2 migrates them). The
  `key` moves from `<Cart>` to the provider. useLocalStorageState.ts and its test stay
  unchanged but unused by Cart. No hand-written store and no Redux in acme-orders; the
  hand-written vs Zustand comparison is examples/2.9/cart-store-contract.test.ts plus
  one table in the lab.
- Verification 2026-11-24/25: npm: zustand latest 5.1.0 (2026-11-06), optional peers
  react, @types/react, immer, use-sync-external-store; @reduxjs/toolkit 2.14.0 exists,
  latest 2.15.0 (2026-11-18), pin kept; react-redux 9.3.1 latest. Docs fetched:
  react.dev useSyncExternalStore (snapshot caching, resubscribe on new `subscribe`,
  blocking restart for store changes during transitions, getServerSnapshot); Zustand v5
  migration (selectors returning new references loop; useShallow; persist no longer
  writes at creation; stricter replace types), persist, scoped vanilla store pattern,
  useShallow, TypeScript curried `create<T>()(...)`; redux.js.org createSlice,
  configureStore, react-redux hooks (stabilityCheck/identityFunctionCheck "once").
  Typings checked after a throwaway scratch install (deleted). Probes (deleted)
  confirmed: tearing headlessly (direct reads `0,1`, useSyncExternalStore `1`, three
  runs); the uncached-getSnapshot message and "Maximum update depth exceeded" for a
  Zustand object selector; selector render counts; sync persist hydration, corrupt
  JSON, version-mismatch message, throwing setItem; per-tenant scoped stores under
  StrictMode never render another tenant's lines; RTK/Immer errors and the react-redux
  stability warning; "Missing getServerSnapshot..." from renderToString; happy-dom
  popstate on `history.back()`. Unverified items are listed in the plan, section 6.

## 2026-11-25 — Section 2.9.1

- Version box follows plan section 5 and omits TanStack Query and Zod (no Chapter 2.9
  code imports them). No terms defined and no examples, as planned. The scenario names
  "a plain global object" rather than "store", because the term external store is
  defined only in Section 2.9.3.

## 2026-11-25 — Section 2.9.2

- MDN checked that day: History.pushState (adds an entry, no load, never `hashchange`,
  same-origin URL), History.replaceState (rewrites the current entry), Window popstate
  (fires on history traversal, not on pushState/replaceState), URLSearchParams (strips a
  leading `?`, `get` returns null, spaces as `+`). happy-dom 21.0.4 with
  `url: "https://acme.test/"` matched them in examples/2.9/url-filter.tsx (pushState
  grows `history.length`; `history.back()` fires `popstate`); no difference found, so no
  version note.
- React DevTools "Highlight updates when components render" could not be verified on
  react.dev (react.dev/learn/react-developer-tools names only the Components and
  Profiler panels), so the section names a render log and the Profiler (Chapter 2.10)
  instead.
- Mistake 2 (shared state for a value one component reads) is printed by the `context`
  variant of examples/2.9/colocation.tsx: page-level state provided through a context
  re-renders the page and the history like lifting does. The effect-sync mistake's fix
  re-renders with a version counter in `useState` and reads the URL during render; the
  comment points to Section 2.9.3, which replaces it with useSyncExternalStore.

## 2026-11-25 — Section 2.9.3

- The reusable store lives in examples/2.9/external-store.ts (no JSX, so .ts):
  `createExternalStore<T>` (skips `Object.is`-equal writes) and
  `useStoreSelector(store, selector)`. Later 2.9 examples may import it.
- examples/2.9/uncached-snapshot.tsx: in React 19.3.1 under `act`, "Maximum update depth
  exceeded" is thrown out of `act` (not delivered to `onUncaughtError`), so the example
  catches it and prints its first sentence; the "The result of getSnapshot should be
  cached to avoid an infinite loop" line is React's own console.error output. Matches
  react.dev's troubleshooting entry; no version note needed.
- examples/2.9/server-snapshot.tsx does not import dom.ts (server rendering needs no
  DOM). Its long error line is folded with `fold -s -w 90`; trailing spaces left by fold
  are stripped when pasted.
- Tearing (examples/2.9/tearing.tsx) uses the plan's timings (40 cells, 3 ms, store
  change at 30 ms) and reuses `createExternalStore`; five runs and three later runs all
  printed `direct ... 0,1` and `synced ... 1`.
- Glossed inline, no rows: listener, subscription, middleware. React DevTools not used
  in the diagnosis (not verified); the diagnosis counts store calls and logs
  `Object.is` of two `getSnapshot` calls instead.

## 2026-11-25 — Section 2.9.4

- Installed zustand 5.1.0 in the repository root devDependencies with
  `npm install -E -D zustand@5.1.0` (npm registry re-checked that day: latest 5.1.0,
  published 2026-11-06; peers react, @types/react, immer, use-sync-external-store, no
  dependencies). The output shown comes from a reinstall piped through
  `fold -s -w 90` (the first run's npm warning line was longer than 90 characters);
  npm's install-scripts warnings concern esbuild and fsevents from tsx. acme-orders is
  untouched (Section 2.9.7).
- Docs checked that day: zustand.docs.pmnd.rs migrating-to-v5 (new-reference selectors
  may loop, "Maximum update depth exceeded"; useShallow; `createWithEqualityFn` in
  `zustand/traditional`; use-sync-external-store a peer; complete state required with
  `replace: true`), testing guide (resets with `getInitialState()` and
  `setState(initialState, true)` in Jest/Vitest mocks), devtools middleware (from
  `zustand/middleware`, connects to the Redux DevTools browser extension). The migration
  page imports useShallow from `zustand/shallow`; 5.1.0's `zustand/shallow` re-exports it
  from `zustand/react/shallow`, which the examples use. Installed source checked:
  `react.mjs` calls `React.useSyncExternalStore`; `setState` skips `Object.is`-equal
  results and notifies listeners otherwise. No difference between docs and behavior, so
  no extra version note beyond the planned one.
- Broken file: examples/2.9/broken/replace-partial.ts (`setState({ count: 1 }, true)`
  on a two-field state) gives a real TS2769 whose last line says `note` is missing; the
  curried-create alternative was not needed. examples/2.9/broken/tsconfig.json copies
  Chapter 2.8's.
- What-if (b) and the v4-upgrade mistake share one file,
  examples/2.9/zustand-object-selector.tsx (broken, useShallow and split variants,
  error caught out of `act` as in 2.9.3); zustand-selectors.tsx holds what-ifs (a) and
  (c). The mutation mistake shows that listeners do run (the returned `{ lines }` is a
  new object, so `set` merges and notifies) but the `lines` selector returns the same
  array, so the reader stays "(empty)".
- The contract test (examples/2.9/cart-store-contract.test.ts) resets the module-level
  Zustand store in `beforeEach` with `setState(getInitialState(), true)` and builds a new
  hand-written store per test; its output is shown with timings removed by `sed` and the
  duration line dropped by `grep`, so it is identical across runs.
- Glossary rows: Zustand (Part-plan term) and useShallow (API row, as the plan allowed).


## 2026-11-25 — Section 2.9.5

- Docs checked that day: zustand.docs.pmnd.rs persist reference (default storage
  `createJSONStorage(() => localStorage)`, options name/storage/partialize/version/
  migrate/merge (shallow by default)/onRehydrateStorage/skipHydration; it says nothing
  about a throwing `setItem` or about synchronous hydration) and useStore reference
  ("Using scoped (non-global) vanilla store in React": factory + `useState` + context +
  a hook that throws outside the provider). Installed 5.1.0 source and typings agree.
- Verified by real runs (zustand 5.1.0, happy-dom 21.0.4), not contradicting the docs
  (undocumented, so taught from output, no extra version note): a throwing `setItem`
  escapes from the action that called `set`, after the state changed
  (examples/2.9/persist-failing-storage.ts); a throwing storage getter makes
  `createJSONStorage` return undefined and persist warn "[zustand persist middleware]
  Unable to update item ..." on each `set`; corrupt JSON gives `hasHydrated()` false
  and the error in `onRehydrateStorage`'s callback; nothing is written at creation
  (the planned version note). Fix taught: examples/2.9/safe-storage.ts
  (`safeStorage(getStorage)`, `safeLocalStorage`), the shape of the lab's storage.ts.
- The global-store mistake (`persist.setOptions({ name })` + `rehydrate()` in an
  effect), previously unverified, shows a real leak: tenant jp's first render shows us's
  lamp, and because nothing was saved for jp, the default path keeps the current lines
  and the next `set` saves us's lamp under jp's key.
- Example layout differs from the plan's file list: the factory and guard live in
  examples/2.9/tenant-cart-store.ts (no JSX; reused by persist-rehydrate.ts,
  persist-failing-storage.ts and the mistake), the provider and render log in
  examples/2.9/tenant-cart.tsx. The factory takes an injectable `getStorage` (not a
  `PersistStorage` default parameter: passing `undefined` to a default parameter
  silently fell back to localStorage in a first run). The cart reuses Section 2.9.4's
  `cartReducer` from zustand-cart-store.ts. The tenant-cart example renders under
  StrictMode on purpose (6 stores for 3 mounts is part of the lesson). Output lines over
  90 characters are avoided by printing saved skus (helper `savedSkus`) and, for the
  persist warning, `2>&1 | fold -s -w 90`.
- localStorage size limit not stated as a number (MDN not checked); IndexedDB named
  only. Middleware and rehydration glossed inline; glossary rows added for persist
  middleware and scoped store (API rows the plan allowed).

## 2026-11-25 — Section 2.9.6

- Installed from the repository root `npm install -E -D @reduxjs/toolkit@2.14.0
  react-redux@9.3.1` (root devDependencies only; acme-orders untouched). `npm ls`:
  immer 11.2.10 and redux 5.0.1 via RTK, use-sync-external-store 1.7.0 via react-redux.
  npm registry 2026-11-25: RTK latest 2.15.0 (2026-11-18); 2.14.0 kept for the
  comparison as the plan decided; react-redux 9.3.1 is latest. versions.md row updated.
- Docs checked 2026-11-25: redux.js.org configureStore (thunk, dev checks, devTools
  true), getDefaultMiddleware (development: actionCreatorInvariant,
  immutableStateInvariant, thunk, serializableStateInvariant; production: thunk only),
  createSlice (Immer case reducers, `<name>/<key>` types, `selectors`), react-redux
  hooks (`===` default, `shallowEqual`, stabilityCheck/identityFunctionCheck "once",
  since 8.1.0), "Usage with TypeScript" (`.withTypes()` hooks, react-redux 9.1.0+;
  RootState/AppDispatch inferred from the store), immerjs.github.io/immer/return
  (mutate or return, implicit arrow returns count; `void` or braces). Installed typings
  agree (`withTypes` on useSelector/useDispatch/useStore; `produce as createNextState`).
- Verified by real runs, not contradicting the docs: the arrow case reducer
  `(state, action) => state.skus.push(...)` is rejected by tsc (TS2322: returns
  `number`, not a CaseReducer), so the trap is shown as a broken/ file; run untyped it
  throws the same Immer error. The mutate-and-return error's stack trace ends in Immer
  and RTK internals, not in the user's case reducer (the check runs after the reducer
  returns); the diagnosis says so instead of the planned "stack runs through your case
  reducer". The react-redux stability warning prints the message, then an object with
  `state`, `selected`, `selected2` and `stack`; the book trims to the message with grep
  and sed and says so.
- Example layout: the realistic slice lives in examples/2.9/rtk-cart-slice.ts (no JSX;
  `makeStore` factory, RootState/AppDispatch types, slice `selectors`), used by
  rtk-cart.tsx, rtk-selector-warning.tsx and rtk-cart-slice.test.ts (testing step).
  What-if (c) (frozen state) is merged into rtk-counter.ts, as the plan allowed; the
  optional immer-produce.ts was not written. rtk-counter.ts uses a `skus` list rather
  than a number so the `{ type: 'cart/added', payload: 'p1' }` shape matches the plan.
  The slice's update action is named `quantityChanged`, as in the plan.
- Redux DevTools extension named only as the tool configureStore connects to (the
  configureStore page says so); its UI is not described. The comparison table omits a
  "typical fit" row to stay within the word ceiling; the fit is stated in the opinion
  paragraph below it. Immer is said to freeze its result without "in development only"
  (only the development run was shown). Glossary: Immer, Redux Toolkit, and the API row
  "react-redux hooks (useSelector, useDispatch)".

## 2026-11-25 — Section 2.9.7

- Installed from acme-orders/ `npm install -E zustand@5.1.0` (dependencies: runtime code
  in the web app). The book shows the real output folded at 90 columns, trailing space
  stripped; the install time varies. versions.md Zustand row updated.
- Lab layout as planned: web/src/store/storage.ts (`safeStorage` + `safeLocalStorage`,
  the same code as examples/2.9/safe-storage.ts, copied, not imported), cartStore.ts,
  CartStoreProvider.tsx, preferencesStore.ts, their tests, cart/CartBadge.tsx. The
  persist options set no `version`, so the envelope carries persist's default
  `version: 0`; the key's `:v2` marks the format change. cartStore.test.ts uses an
  in-memory `StateStorage` (no DOM); the throwing-storage test wraps a storage whose
  `setItem` throws in `safeStorage`, since `createCartStore` uses the storage it is given.
- Verified (previously unverified in the plan): `flushSync(() => dispatch(...))` on the
  Zustand store commits before `focus()` under StrictMode; the existing focus test
  passes unchanged.
- No test helper for the cart provider: Cart.test.tsx's `renderCart` wraps Cart in
  `<CartStoreProvider>` inline (its only caller). Because subtotal and tax now render
  only with `showTaxBreakdown` on (default off), Cart.test.tsx's `beforeEach` turns the
  breakdown on; a new test covers both View toggles through their labels. Preferences
  across a tenant switch are tested in App.test.tsx, not in preferencesStore.test.ts
  (the store has no tenant); preferencesStore.test.ts covers defaults, a saved toggle
  restored by `persist.rehydrate()`, and a wrong-shape value ignored.
- The keyed provider wraps the header (for the badge), so the header remounts on a
  tenant switch; App.test.tsx re-queries the `<select>` after each switch (stated in
  the book). CartLines.test.tsx's existing tests are unchanged (the preferences store is
  global; CartLines needs no provider) and gain one compact-lines test.
- `useLocalStorageState` and its tests are kept unchanged (no longer used by Cart), as
  the plan says; the book states it in one sentence.
- acme-orders tests: 75 -> 86 (cart store 6, preferences 3, Cart 1, CartLines 1).

## 2026-11-25 — Section 2.9.8

- Clinic case 3 is the plan's replacement: a stored `itemCount` drifting from `lines`
  (examples/2.9/clinic-stored-derived.ts, vanilla `createStore`, no DOM needed).
- Case 2 (clinic-server-data-in-store.tsx) copies server data with a store action that
  calls `queryClient.fetchQuery` once; a header reads the same query with useQuery, so
  the invalidation refetches the cache while the copy stays at 2. The fixed variant has
  no copy (its output line omits the store count) and a store holding only `selectedId`.
  In-file fake fetch (10 ms), no fake-api copy, as the plan says.
- Case 1 reuses examples/2.9/zustand-cart-store.ts (same chapter folder). The claim that
  a getState() reader updates when something else re-renders it was not shown, so it is
  not made.
- Debugging method: the devtools middleware and Redux DevTools are named only by
  reference to Section 2.9.4 (no new UI claims); no `::: version` note needed (no new
  version-sensitive behavior).

## 2026-11-25 — Section 2.9.9

- Independent 1 (URL hook): the setter takes a `replace` flag (pushState by default,
  replaceState when set) instead of always using replaceState, because the plan's "Back
  restores the old value" only holds for a pushed entry; matches Section 2.9.2's rule
  (replace while typing, push for deliberate steps).
- Challenge 2 (cart migration): solved with a custom storage `getItem` that falls back
  to the `:v1` key once (removes it, validates it, writes the `:v2` envelope), not with
  persist's `migrate` (different key, no version to compare). The wrapped storage is
  typed as `Pick<Storage, ...>` because `StateStorage.getItem` may return a promise.
- Challenge 1 caches the last selection in a `useRef` read inside getSnapshot (as
  useShallow does); no useMemo.

## 2026-11-25 — Section 2.9.10 choices

- The plan's ten questions are used with shorter wording to fit the 1,050 ceiling
  (first draft 1,213 words; trimmed to 1,047, answers 80-87 words). Follow-up 3 asks why
  `startTransition` cannot defer a store write (docs-backed in Section 2.9.3) instead of
  a performance remedy that no example shows.
- Senior angles: Q6 (tenant isolation; keys isolate display, authorization is the
  server's, Part 08), Q7 (corrupt, tampered, old and unwritable saved data; migrations),
  Q8 (remove server and local state first, then Zustand vs Redux Toolkit). Answers cite
  example files only; memoization (Chapter 2.10) and server rendering (Part 03) appear
  only as references, never needed to answer.

## 2026-11-25 — Section 2.9.11 quiz

- Nine questions (plan count), three "what does this print" files in examples/2.9/quiz/
  that vary the chapter's examples: q1-readers.tsx adds a same-value `setState({ count:
  0 })`, so only the selector-less reader re-renders for it; q3-persist.ts also prints
  the first write over the corrupt key; q5-same-value.ts imports ../external-store.ts
  and adds a mutate-then-set case. Each was run three times with identical output.
- Not quizzed, to stay at 149 prose words (ceiling 150): getServerSnapshot, tearing
  output, migrate/version, Redux `useSelector` warnings (interview Q2, Q3, Q7, Q8 cover
  them). No glossary rows (no new terms). Answer notes in the chapter plan.

## 2026-11-25 — Section 2.9.12 summary and cheat sheet

- examples/2.9/cheat-sheet.tsx is self-contained except for ./dom.ts and
  ./safe-storage.ts: a URL store (popstate plus self-notify), a persisted global
  preferences store, a per-tenant scoped cart store (createStore + persist, partialize,
  guarded merge, keyed provider), a primitive selector and a useShallow selector, and
  a tiny RTK slice. Output shows render counts, a malformed jp save ignored, and the
  saved JSON. Three runs identical, nothing on stderr.
- Further reading limited to react.dev, the Zustand docs, redux-toolkit.js.org,
  react-redux.js.org, immerjs.github.io and MDN (15 pages, fetched 2026-11-25). The
  redux-toolkit.js.org and react-redux.js.org URLs 301-redirect to redux.js.org; the
  original addresses are listed (the allowed domains) and the redirect targets were
  fetched and match. MDN's pushState page does not itself say no popstate fires; the
  popstate page does, so both are listed.

## 2026-11-25 — Section 2.9.13 answer key

- Solutions in examples/2.9/solutions/ as the 2.9.9 notes planned; one extra file,
  ex-cart-why-not-migrate.ts, backs the answer key's claim that persist's `migrate`
  cannot move the 2.4.7 cart: with `name` set to the `:v2` key persist never reads
  `:v1`; with `name` set to the `:v1` key the bare `CartState` has no envelope
  `version`, so `migrate` is not called (real run: 0 calls, 0 lines both ways).
- ex-cart-migration.ts types the wrapped storage as `Pick<Storage, ...>` and its test
  uses an in-memory storage (no DOM); ex-notes-store.test.ts likewise. The online
  store fakes `navigator.onLine` with `Object.defineProperty` and a flag (demo only).
- Test output is pasted through `sed` to strip per-test durations and `duration_ms`
  (the only varying lines), as in 2.8.13. Prose trimmed to the 770 ceiling (chapter
  6,596); interview notes are 1-2 sentences where the plan notes allowed.

## 2026-11-25 — Chapter 2.9 review

Findings and details: reviews/chapter-2.9.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,951 prose words (was 6,596). All 43 node/tsc output
commands re-run twice after the fixes and matched; the three lab commands re-run and
matched (test names and order identical, durations aside); npm installs re-run as
no-ops; 58 file-titled blocks identical to their files, 8 excerpts found in their files.
react.dev useSyncExternalStore re-fetched today; facts unchanged.

- Applied: 2.9.4's broken/ tsc command now filters to replace-partial.ts (2.9.6 had
  added a second broken file, so the old command printed both).
- Applied: 2.9.6 table, react-redux has 2 dependencies, not 1.
- Applied: cheat sheet `merge` copies only the guarded `lines`, not the whole saved
  object; re-run, output unchanged.
- Applied: three over-long prose lines in 2.9.2 re-wrapped.
- Applied (depth, steps 7-9): 2.9.2 diagnosis, when not to use the URL, escaping vs
  `href`; 2.9.3 resubscribe symptom and store-level tests; 2.9.4 when not to use
  Zustand, devtools `enabled` in production; 2.9.5 derived-value diagnosis, cross-tab
  staleness and the storage-event fix; 2.9.6 Immer diagnosis wording, proxy cost.
- Declined: longer interview answers (80-87 words each; section at its ceiling).
- Declined: wrapping table rows and a link line over 90 characters (cannot wrap).
- Declined: naming `useCallback` for `subscribe` (memoization is Chapter 2.10).

## 2026-11-25 — Chapter 2.10 plan (approved automatically)

Plan: course/plans/chapter-2.10.md. Sections (book/02-react/): 2.10.1 Why this matters,
objectives and prerequisites; 2.10.2 Measuring renders: the Profiler API and React
DevTools; 2.10.3 Skipping re-renders with memo; 2.10.4 useMemo and useCallback; 2.10.5
React Compiler: automatic memoization; 2.10.6 Adopting the compiler: setup, directives
and bail-outs; 2.10.7 Virtualization: rendering only the visible rows; 2.10.8 Guided lab:
a 5,000-row order table, measured, windowed and compiled; 2.10.9 Common mistakes and
debugging clinic; 2.10.10 Exercises; 2.10.11 Interview questions; 2.10.12 Self-check
quiz; 2.10.13 Summary, cheat sheet and further reading; 2.10.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections, as in Chapter 2.7):
  profiling first (every later claim is measured), memo and useMemo/useCallback by hand
  before the compiler, the compiler in two sections (how it works; adopting it),
  virtualization last. No deviation from course/plans/part-02.md: term owners as
  planned; lazy/code splitting stays Section 2.7.6's (2.10 only measures the chunk in
  the lab); Core Web Vitals only as a forward reference to Chapter 3.10.
- Budget 6,600 prose words (Part target 6,500, within 10%), section budgets as
  ceilings: core 3,000, interview 1,050 (10 questions, 80-100-word answers), Answer Key
  700-770.
- Render counts from 2.10.2 on come from `<Profiler onRender>`, not module counters:
  mutating a module variable during render makes React Compiler skip the component
  (probe: CompileError "This value cannot be modified"), which 2.10.5 shows as a
  what-if. Timings are never pasted; only counts, phases, DOM row counts and comparisons
  stable across three runs.
- Compiled examples run headlessly through examples/2.10/react-compiler.mts, a
  synchronous `registerHooks` load hook that compiles each .tsx with Babel
  (babel-plugin-react-compiler first, then @babel/plugin-transform-typescript and
  @babel/plugin-transform-react-jsx automatic) and short-circuits; the same file runs
  uncompiled with `node --import tsx`. A hook placed after tsx's sees JSX already
  compiled away and does nothing, so the hook reads the source itself.
  examples/2.10/show-compiled.mts prints compiler output and logger events.
- Virtualization is hand-written (no dependency); TanStack Virtual 3.14.28 and
  react-window 2.5.4 are named in a comparison only. ESLint is not installed
  (Part 10); the compiler lint rules are named, and the lab's compiler health test
  covers the same ground headlessly.
- Install plan (exact pins, `-E`): Section 2.10.5, root devDependencies:
  babel-plugin-react-compiler@1.0.0 @babel/core@7.29.13 @types/babel__core@7.20.5
  @babel/plugin-transform-typescript@7.29.15 @babel/plugin-transform-react-jsx@7.29.7.
  Section 2.10.8, acme-orders devDependencies: the same plus @rolldown/plugin-babel@0.3.1.
  Babel 7 rather than npm-latest Babel 8, because the compiler's typings (built on
  @babel/types 7) fail tsc with Babel 8 under skipLibCheck false; builds were identical.
  versions.md rows added/updated.
- Lab (Part plan files plus additive changes, decided in automatic mode):
  VirtualOrderTable.tsx + test, perf/measure.tsx, vite.config.ts (compiler via
  `babel({ presets: [reactCompilerPreset()] })` and a `profiling` mode alias to
  react-dom/profiling, array alias form for tsc); additions: perf/generateOrders.ts, an
  `acme-bulk` tenant with 5,000 generated orders (fake-server seed and App tenant list),
  `useOrderTableRows()` exported from OrderTable.tsx, OrderHistory's Results rendering
  VirtualOrderTable, web/test/react-compiler.mts, perf/compiler.test.ts (every component
  compiles except CheckoutForm's documented try/finally skip; CheckoutForm unchanged),
  scripts `test:compiled` and `build:web:profiling`. No manual memoization in the lab.
- Verification 2026-11-25: npm versions (babel-plugin-react-compiler latest 1.0.0;
  @vitejs/plugin-react 6.3.0 optional peers @rolldown/plugin-babel,
  babel-plugin-react-compiler, oxc-transform-react; @rolldown/plugin-babel 0.3.1; Vite
  8.3.8 latest). Docs fetched: react.dev compiler introduction, installation (Vite via
  `reactCompilerPreset` + @rolldown/plugin-babel; plugin-react 6 removed the inline babel
  option), configuration, compilationMode, "use no memo", debugging,
  eslint-plugin-react-hooks; Profiler, Performance tracks, memo, useMemo, useCallback;
  the @vitejs/plugin-react 6.3.0 README. Scratch probes (deleted): Babel compile shows
  `_c` from react/compiler-runtime and `$[i] !== dep` caches; headless compiled run
  skips the child (Profiler log, three runs identical); Vite 8 builds a tiny app and a
  copy of acme-orders/web with the compiler; tsc passes with Babel 7; profiling-mode
  build works; the existing 85 web tests pass compiled and uncompiled; happy-dom
  supports scrollTop and scroll events for windowing. Unverified items are listed in
  the plan, section 6 (DevTools Profiler UI details, panicThreshold values, production
  headless Profiler run, memoization-for-correctness repro, real lab build sizes).

## 2026-11-25 — Section 2.10.2 profiling

- examples/2.10/dom.ts created as a copy of examples/2.9/dom.ts (Chapter 2.10 header).
- examples/2.10/render-log.ts `createRenderLog()` returns `onRender`, `entries`, `lines()`
  ("id:phase"), `counts()` and `clear()`; later 2.10 examples take render counts from it.
- The plan's optional `actual <= base` comparison was dropped: in three probe runs of
  order-search-profiled.tsx `actualDuration` was slightly above `baseDuration` for every
  update, which would need an explanation the docs do not give; durations are not printed.
- Verified 2026-11-25: `NODE_ENV=production` headless run (profiler-production.tsx): React's
  `act` is undefined, onRender is called 0 times (4 in development); the example sets
  `IS_REACT_ACT_ENVIRONMENT` to false, waits with `sleep`, and sleeps after unmount (without
  it the development scheduler threw "window is not defined" after cleanup).
- DevTools Profiler UI: react.dev's developer-tools page names only the Components and
  Profiler panels; record/stop, a bar per commit and gray components that did not render
  come from the React blog post "Introducing the React Profiler" (2018,
  legacy.reactjs.org), stated as such with a "labels may differ" hedge.

## 2026-11-25 — Section 2.10.3 memo

- Verified (uncompiled, React 19.3.1; resolves the plan's open item): a `<Profiler>` placed
  around a memo component still calls onRender with "update" when the parent re-renders,
  even though the memo component was skipped (the Profiler itself re-rendered). Section
  2.10.3 therefore counts renders with the Profiler inside the memoized component's body
  and says so; later 2.10 examples should do the same.
- Realistic example stabilizes `onOpen` by passing the state setter (`setOpenId`) instead of
  an inline arrow (the plan's "stable dispatcher" option); useCallback is left to 2.10.4.
- The "JSX children defeat memo" what-if is shown by real output only; react.dev's memo
  page has no dedicated pitfall for it, so the text does not attribute it to react.dev.

## 2026-11-25 — Section 2.10.4 useMemo and useCallback

- What-if (b), the omitted dependency, became the section's step-7 mistake in its own file,
  examples/2.10/usememo-stale-deps.tsx (the plan allowed splitting usememo-pitfalls.tsx);
  usememo-pitfalls.tsx keeps what-ifs (a) and (c).
- The realistic example compares a Plain and a Memoized OrderHistory sharing one view, and
  useCallback's dependency list uses an updater (`setRecent((r) => ...)`) to show the
  Section 2.3.3 technique; row renders are counted with a Profiler inside `memo(OrderRow)`
  (the 2.10.3 rule).
- Verified (React 19.3.1, uncompiled): under `<StrictMode>`, useMemo's calculation ran
  twice on mount and twice per dependency change, 0 times when no dependency changed,
  matching react.dev; no version note needed.
- The memoized-selector example selects the source array and primitives from a Zustand
  store and derives with useMemo; the inline `filter` selector loop is cross-referenced
  to Section 2.9.4, not re-run. Reselect is named once, no code.
- react.dev useMemo and useCallback pages re-fetched 2026-11-25; facts as in the plan.

## 2026-11-25 — Section 2.10.5 React Compiler

- Installed in root devDependencies (exact pins, versions re-checked on npm the same day):
  babel-plugin-react-compiler 1.0.0, @babel/core 7.29.13, @types/babel__core 7.20.5,
  @babel/plugin-transform-typescript 7.29.15, @babel/plugin-transform-react-jsx 7.29.7.
  The book shows npm's output with the install-scripts warnings (esbuild, fsevents, from
  earlier packages) removed by `grep -v`. versions.md rows updated.
- The compile hook keeps the plan's name, examples/2.10/react-compiler.mts (not
  compiler-hook.mts); it passes `configFile: false, babelrc: false` so only its plugins
  run. show-compiled.mts prints each logger event with the function's start line and
  removes duplicates (the ref-in-render function reported the same CompileError three
  times); its output keeps JSX but the compiler rewrites parameters (`Label(t0)`), so
  parameter type annotations disappear in the printed code.
- Verified 2026-11-25: a hook that compiles tsx's output (registered after tsx) leaves
  render counts unchanged (JSX already gone); `node --import ./examples/2.10/react-
  compiler.mts --import tsx` still compiles (tsx's async `module.register` hook prints a
  DEP0205 deprecation warning in that order; the book uses the hook alone).
- Realistic example finding (not in the book, words): with an inline arrow written inside
  `.map()` (`onOpen={(id) => setOpenId(id)}` per row), the compiled rows still re-render
  (1,200 per keystroke): the compiler caches the map callback but each call creates a new
  arrow per row. compiler-order-rows.tsx therefore defines `onOpen` once in the component
  body (as 2.10.3 did); compiled row renders are then 0. Candidate for the 2.10.9 clinic.
- react.dev re-fetched (introduction, installation, debugging, compilationMode, target,
  rules): facts as in the plan; react.dev's debugging page says only "the ✨ badge", the
  installation page "Memo ✨"; the book writes "Memo" sparkle badge.

## 2026-11-25 — Section 2.10.6 Adopting the compiler

- Vite config shown as a `// snippet:` block (Vite is not a root dependency): `react()` plus
  `babel({ presets: [reactCompilerPreset({ compilationMode: "infer", panicThreshold:
  "none", logger })] })`. The exact text was built (`vite build`) and type-checked (`tsc`,
  skipLibCheck false; needs zod present, as in acme-orders) in a scratch app with Vite
  8.3.8, @vitejs/plugin-react 6.3.0, @rolldown/plugin-babel 0.3.1, @babel/core 7.29.13,
  @types/babel__core 7.20.5, babel-plugin-react-compiler 1.0.0; the logger printed the
  CheckoutForm skip during the build. Scratch deleted. `reactCompilerPreset` passes every
  babel-plugin-react-compiler PluginOptions field through (typings: `ReactCompilerBabel
  PluginOptions = PluginOptions`); its default filter is a code regex, and in annotation
  mode it only lets through files containing a `"use memo"` string.
- panicThreshold values verified on react.dev and in the 1.0.0 typings: `"none"` (default,
  recommended for production), `"critical_errors"`, `"all_errors"` (resolves the plan's
  open item).
- eslint-plugin-react-hooks NOT installed (Part 10 owns ESLint): the section names the
  rules from react.dev and shows the flat-config snippet copied in meaning from the 7.1.1
  README (read from the npm tarball, deleted); no lint output is shown.
- Verified behavior (1.0.0): CompileSkip for `"use no memo"` prints the reason
  "Skipped due to '[object Object]' directive." (shown as is, noted in the text); a late
  `"use no memo"` is ignored (react.dev agrees); `"use memo"` on a lowercase function
  compiles in annotation and infer mode (what-if c resolved); `compilationMode: "all"`
  compiles a plain helper with `_c(5)`, and calling it outside a render threw "Invalid
  hook call" (throwaway probe, not quoted as output).
- Audit findings: `try`/`finally` without catch -> "(BuildHIR::lowerStatement) Handle
  TryStatement without a catch clause" (with catch: "...with a finalizer ('finally')
  clause"); rewriting to `await submit().finally(() => setBusy(false))` compiles (probe).
  Prop mutation through a method (`statuses.sort()`, `.push()`, `.reverse()` via alias) is
  NOT detected (CompileSuccess); direct assignment `statuses[0] = ...` is detected
  ("Modifying component props or hook arguments is not allowed"). Candidate for 2.10.9.
- Mistake reproduced headlessly (resolves the plan's open item): an effect with a
  per-render object in its deps used as an implicit refresh: uncompiled 3 fetches, compiled
  1, compiled with `"use no memo"` 3, fixed (handler reloads, primitive deps) 3.
- Glossary rows added (plan allowed): compilationMode; `"use memo"` / `"use no memo"`
  directives.

## 2026-11-25 — Section 2.10.7 Virtualization

- The windowing arithmetic is a separate pure module, examples/2.10/window-range.ts
  (`windowRange({ scrollTop, rowHeight, viewportHeight, count, overscan })` returning
  `[first, last)`; negative scrollTop clamped to 0, for Safari's overscroll bounce per
  MDN), with a node:test file examples/2.10/window-range.test.ts (added beyond the plan's
  example list, because headless runs cannot exercise real layout).
- Table ARIA verified on MDN (aria-rowindex, aria-rowcount): 1-based, header row counted,
  so the table uses `aria-rowcount={count + 1}`, header `aria-rowindex={1}`, data row i
  `i + 2`. The plan's probe numbers (rows 123-138) counted without the header; the book
  prints 124-139. MDN scrollTop and scroll event pages checked (settable, double, events
  can fire at a high rate).
- What-if (c) index keys is NOT in 2.10.7; it stays in the 2.10.9 clinic (plan item 1),
  forward-referenced from 2.10.7.
- In windowed-orders.tsx the full table gets no onScroll handler (otherwise each scroll
  re-rendered all 5,000 rows, a distraction). `windowed mount cheaper: true` held in 8
  runs, so the boolean is printed.
- Height-mismatch mistake: happy-dom does no layout, so the example adds up inline style
  heights (spacer + rows) to show the blank band (CSS 24 px vs ROW_HEIGHT 32 -> 32 px).
  Verified in a throwaway headless Chrome probe (Chrome.app --headless --dump-dom, plain
  JS with the same arithmetic; scratchpad, deleted): 32 px blank band at scrollTop
  4000/8000; at maximum scroll the last rendered row was 4998 (row 4999 unreachable);
  CSS 40 px showed no band but scrollHeight changed while scrolling. Container without a
  height: clientHeight 160000, setting scrollTop left it 0, 0 scroll events on it, the
  window scrolled. The plan's "last rows unreachable" holds for rows shorter than the
  constant only; the book states only the measured case.
- Library peers re-checked on npm the same day: @tanstack/react-virtual 3.14.28 (react
  ^16.8 || ^17 || ^18 || ^19), react-window 2.5.4 (react ^18 || ^19; exports List and
  Grid per its README). Not installed.

## 2026-11-25 — Section 2.10.8 Guided lab: windowed and compiled order table

- Tests with the compiler: `npm test` stays uncompiled (as in every earlier chapter) and a
  new `npm run test:compiled` runs the same suite through web/test/react-compiler.mts (a
  copy of examples/2.10/react-compiler.mts). Reason: the uncompiled run still fails a
  component that only works when memoized; the compiled run matches what Vite ships. The
  book recommends running both in CI. Both pass 95/95 (two runs each).
- VirtualOrderTable owns each row's `<tr>` (key, `aria-rowindex`, `aria-busy`, fixed
  height, `white-space: nowrap`) and its render prop returns the cells, because the row
  height is the windowing contract; OrderHistory's `Row` became `Cells` (a fragment of
  `<td>`s). The thead moved into VirtualOrderTable. Deviation from the plan's sketch
  (`<Row>` as the render prop result); OrderHistory.test.tsx and App.test.tsx unchanged.
- `scrollTop` state lives in a `Viewport` part inside `<OrderTable>`, so a scroll does
  not re-render (and re-sort) the root. The container uses `maxHeight` (a short list
  shrinks the box) and `tabIndex={0}`.
- windowRange lives in web/src/perf/windowRange.ts: Section 2.10.7's function plus one
  clamp of scrollTop to `count * rowHeight - viewportHeight`, so a list that shrinks
  under a deep scroll position (a new search) shows its last rows instead of none (the
  browser's clamping scroll event was not verified, so the code does not rely on it).
- Baseline (plan step 4) measures one sort click on the full OrderTable with a Profiler
  inside each row (web/src/perf/fullTable.test.tsx: 5,000 row mounts, then 5,000 row
  updates in one commit), instead of commits per search keystroke: it stays valid after
  OrderHistory switches to the windowed table. Kept as a permanent reference test.
- Bulk tenant: `acme-bulk`, ids B-10001..B-15000 (nextOrderNumber 15001), two USD
  products; generateOrders uses seven customers, dates 2026-01..11 days 1-28, totals
  `1_000 + (i * 7_919) % 90_000` minor units.
- Compiler health test also treats CompileSkip as a skip and de-duplicates reasons; the
  only skip in web/src is CheckoutForm "(BuildHIR::lowerStatement) Handle TryStatement
  with a finalizer ('finally') clause"; VirtualOrderTable compiles VirtualOrderTable,
  Viewport and Spacer.
- Real builds (Vite 8.3.8; sizes and hashes identical across repeated builds): after the
  windowed table, without the compiler, main chunk 362.50 kB (gzip 111.60), OrderDetails
  0.66 kB; with the compiler 371.33 kB (gzip 114.90), OrderDetails 1.59 kB; profiling
  mode 388.86 kB (gzip 120.29), contains `actualDuration` (normal bundle: 0); the normal
  bundle contains 19 `memo_cache_sentinel` occurrences.
- Not verified in a browser (no browser run in this session): Elements panel row
  replacement, DevTools Profiler recording, the "Memo" badge; the section says so.
- `measure.tsx` is not wrapped around OrderHistory in development (the plan made it
  optional). The scripts are described in prose, not shown as a JSON block, because the
  `test:compiled` line exceeds 90 characters.

## 2026-11-25 — Section 2.10.9 Debugging clinic

- Case list: plan items 1 (index keys in a windowed list) and 3 (optimizing the wrong
  thing) kept; plan item 2 (context churn) replaced by the handler-inside-`.map()` case
  logged in 2.10.5. Reason: memoized-context-value.tsx run compiled gives 0 badge renders
  for both the object literal and the useMemo value (the compiler memoizes the inline
  provider value), so the plan's "memo and the compiler cannot help" premise does not hold
  for the simple case, and 2.10.4 already shows the uncompiled churn.
- Index-keys example adds an "id keys" vs "lifted state" comparison: with id keys a row's
  local state is lost once the row scrolls out of the window and unmounts (output "far and
  back none"); state lifted to the parent survives. Windowing makes row-local state
  short-lived; stated in the text.
- Wrong-target example: a timing boolean (sort click faster with a shared formatter) held
  in six runs but flipped when the two variants ran in the other order (JIT warm-up), so
  it was dropped; the text says timing proved nothing and the evidence is call counts.
  Compiled run: rows skip the sort click (0 formatters per click) but mount still builds
  1,000 formatters.
- Plan text "create the formatter once per tenant (as useFormatMoney does)" is not true of
  acme-orders: `formatMoney` (web/src/domain/money.ts) constructs a new
  `Intl.NumberFormat` per call. The book does not mention it; candidate for an exercise or
  a later lab fix (windowing already limits it to about 17 rows per render).
- No tsc errors quoted, so examples/2.10/broken/ is still not created.

## 2026-11-25 — Section 2.10.10 Exercises

- Challenge 2 changed from the plan's fixed-height `windowRange` with edge-case tests
  (already written and tested in Section 2.10.7: window-range.ts, window-range.test.ts) to
  a known-heights window range (`ex-variable-range.ts`: prefix offsets plus a halving
  search) with edge-case tests. Still pure, no ResizeObserver, no library; extends the
  2.10.7 sentence that variable heights need more work. "Binary search" is not a glossary
  term, so the exercise describes it ("halve the search range") instead of naming it.
- Independent 2 cites Section 2.10.5 only (the compile check needs no 2.10.6 option).
- All six solutions probed with throwaway files; notes in the chapter plan.

## 2026-11-25 — Section 2.10.11 choices

- The plan's ten questions are kept in substance with shorter wording to fit the 1,050
  ceiling (first draft 1,205 words; trimmed to 1,050, answers 81-83 words). Q1 is framed
  as a slow screen in production (profiling build, DevTools Profiler, then counts);
  Q2 drops "why are development timings misleading" from the question but answers it;
  Q9 asks only about costs (the mechanism is the answer's first sentence).
- Every number in an answer comes from an examples/2.10/ file's real output (all 37
  example runs of 2.10.2-2.10.9 repeated on 2026-11-25, unchanged); lab results (row
  counts, compiler test, compiled test run) are named without numbers. No timings.
- Core Web Vitals (Chapter 3.10) and accessibility of windowed tables (Chapter 2.11)
  appear only as forward references, never needed to answer.

## 2026-11-25 — Section 2.10.12 quiz

- Nine questions (plan count), three "what does this print" files in examples/2.10/quiz/:
  q1-inline-handler.tsx (Profiler `id:phase` log for a parent update with a memo Title
  and a memo Refresh given an inline arrow) is also asked compiled via
  react-compiler.mts, because the compiled log differs (`panel:update` only) and
  connects memo (2.10.3) with the compiler (2.10.5); q2-memo-deps.tsx (useMemo
  calculation count; the unchanged-dependency update plus a same-contents object);
  q3-window.ts (windowRange at scrollTop 1000 and near the end, where `last` clamps).
  Each was run three times with identical output; no timings.
- Not quizzed, to stay at 147 prose words (ceiling 150): useCallback's stale closure,
  memoized context values and selectors, the DevTools Profiler UI, overscan choice,
  index keys in windowed rows (interview and exercises cover them). No glossary rows
  (no new terms). Answer notes in the chapter plan.

## 2026-11-25 — Section 2.10.13 summary and cheat sheet

- The cheat sheet is shown with both runs (uncompiled and compiled) because the counts
  differ usefully: compiled, the parent caches child elements, so ScrollInfo's Hint
  never re-renders while the `"use no memo"` LegacyScrollInfo still re-renders its Hint
  on scroll; memo rows and the useMemo filter count the same in both runs.
- Further reading: eight-bullet limit kept by grouping links into four bullets (react.dev
  hooks and Profiler; react.dev compiler pages and eslint-plugin-react-hooks; plugin-react
  README and @babel/core; MDN scrollTop and aria-rowindex). The eslint-plugin-react-hooks
  page now says its `recommended` preset has 18 rules (the plan noted 17); the book
  states no count, so nothing changes.

## 2026-11-25 — Section 2.10.14 answer key

- Challenge 1 (ex-scroll-to-index.tsx): `scrollToIndex` sets the container's
  `scrollTop` and then stores the value read back with `setScrollTop`, instead of
  dispatching a synthetic `scroll` event as the 2.10.10 probe did. A browser's own scroll
  event then sets the same value (React skips it), and no test-only code ships in the
  component. The .tsx file is a module (no top-level render); the test renders it.
- Challenge 2: an overshooting `scrollTop` is not clamped to the list height; the binary
  search returns the last row ({6,7}), matching the 2.10.10 probe notes.
- Section text is generated from a template by a scratch script that inserts solution
  files and real command output; generated three times with byte-identical results.

## 2026-11-25 — Chapter 2.10 review

Findings and details: reviews/chapter-2.10.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,995 prose words (was 6,551). 55 node/tsc/test output
commands re-run twice after the fixes and matched; lab builds identical apart from
durations; 56 file-titled blocks identical to their files, every excerpt line found.
react.dev (Profiler, memo, useMemo, compiler introduction, installation, target,
compilationMode, panicThreshold) and the @vitejs/plugin-react README re-fetched today.

- Applied (kept output): the CompileSkip `[object Object]` is compiler 1.0.0's own
  text (dist/index.js line 107245 interpolates the Directive node's `value`, itself a
  DirectiveLiteral node); our scripts print `event.reason` unchanged. 2.10.6 says so.
- Applied: acme-orders `formatMoney` reuses one `Intl.NumberFormat` per locale and
  currency (module Map); new money.test.ts test counts constructions with
  `t.mock.method`; lab Step 5 shows both excerpts; outputs re-pasted (96 tests; compiler
  adds 8.84 kB). Chapter 2.1's money.ts block stays a snapshot.
- Applied: lab test outputs strip per-test durations and duration_ms (sed/grep).
- Applied: 2.10.6 and interview Q8: keep useMemo/useCallback or test removal; react.dev
  says `memo` itself can be removed safely with the compiler.
- Applied: 2.10.14 note 8 emoji removed; compiler-runtime import cited from
  show-compiled.mts, not the bundle.
- Applied: five over-long prose lines re-wrapped (2.10.3, 2.10.4, 2.10.6).
- Applied (depth, steps 7-9): 2.10.2 actual vs base duration; 2.10.3 deep
  arePropsEqual; 2.10.4 suspend drops the cache, useCallback stale closure, test the
  result; 2.10.5 debugging walkthrough and security; 2.10.6 panicThreshold in
  production; 2.10.7 data still fetched, not access control.
- Declined: longer interview answers (section at its 1,050 ceiling).
- Declined: stripping build durations (text says they vary).
- Declined: rewriting Chapter 2.1's money.ts block (chapter snapshot).
- Declined: a first-index state variation in 2.10.7 (no measured example, no budget).

## 2026-11-25 — Chapter 2.11 plan (approved automatically)

Plan: course/plans/chapter-2.11.md. Sections (book/02-react/): 2.11.1 Why this matters,
objectives and prerequisites; 2.11.2 Semantic HTML, ARIA roles and the accessibility
tree; 2.11.3 Accessible names, descriptions and error messages; 2.11.4 Focus management
and keyboard navigation; 2.11.5 Accessible modal dialogs with `<dialog>`; 2.11.6 Styling
with CSS Modules; 2.11.7 Design tokens and design-system primitives; 2.11.8 Guided lab:
Button, Field and Dialog for Acme Orders; 2.11.9 Common mistakes and debugging clinic;
2.11.10 Exercises; 2.11.11 Interview questions; 2.11.12 Self-check quiz; 2.11.13
Summary, cheat sheet and further reading; 2.11.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections, as in 2.7 and 2.10):
  accessibility first (roles, names/errors, focus/keyboard, dialog), then CSS Modules,
  then tokens and primitives. No deviation from course/plans/part-02.md: term owners as
  planned (accessible name 2.11.3; ARIA roles and semantic HTML 2.11.2; focus management
  and keyboard navigation 2.11.4; CSS Modules 2.11.6; design tokens and design system
  2.11.7); focus() via refs cross-referenced to 2.4.4; design systems at scale forward to
  9.10; Testing Library forward to 10.5, Playwright to 10.6. Earlier forward references
  honored: 2.4.4 focus, 2.5.5/2.5.9 tabs and disclosure, 2.5.7 table/aria-sort, 2.8.4
  design-system submit button, 2.8.6 accessible errors, 2.10.7/2.10.11 aria-rowcount.
- Budget 6,600 prose words (Part target 6,500, within 10%); section budgets are
  ceilings: core 3,000, interview 1,050 (10 questions, 80-100-word answers), Answer Key
  700-770.
- Accessibility assertions without Testing Library: dom-accessibility-api 0.7.1
  (`getRole`, `computeAccessibleName`, `computeAccessibleDescription`,
  `isInaccessible`, `isDisabled`) behind a small helper (examples/2.11/a11y.ts, copied to
  acme-orders/web/test/a11y.ts): `queryAllByRole`/`getByRole(root, role, { name })`,
  `accessibilityTree(root)`, an `inert` check the library lacks. happy-dom 21.0.4 has no
  role or accessible-name API. Testing Library 10.4.2 builds on the same library, so
  Chapter 10.5 replaces the helper.
- happy-dom limits stated once and respected: no default actions for synthetic keys
  (Enter/Space do not click, Tab does not move focus); `<dialog>` showModal/show only
  set `open` (no top layer, inertness, initial focus, Escape, requestClose); close()
  fires `close` synchronously. Examples test the component's own behavior (key
  handlers, showModal/close calls, initial focus via a ref, focus return, onClose);
  browser behavior is cited from MDN/APG and a Chrome 158 headless probe (focus in a
  closed dialog fails; showModal focuses first focusable or [autofocus]; close returns
  focus to the opener). React 19.3.1's client renderer does not write `autofocus`, so the
  Dialog focuses an `initialFocus` ref after showModal().
- CSS Modules in Node: the Chapter 2.7 empty-module hook breaks `import styles from
  "*.module.css"` (SyntaxError: no default export), and a hook registered from the
  first imported module is too late for static imports (ERR_UNKNOWN_FILE_EXTENSION).
  Extends the 2.7 decision: `.module.css` loads as a default export mapping each class
  name in the file to itself; other `.css` stays empty; the hook is registered with
  `--import` (examples/2.11/css-modules-hook.mts; acme-orders/web/test/css-modules.mts,
  added to the `test` and `test:compiled` scripts; web/test/dom.ts loses its CSS hook).
  Examples that import CSS run as `node --import tsx --import
  ./examples/2.11/css-modules-hook.mts <file>`. examples/2.11/css-modules.d.ts
  references `vite/client` (Vite's documented triple-slash alternative).
- Install plan (exact pins, `-E`): Section 2.11.2, root devDependencies
  `dom-accessibility-api@0.7.1`; Section 2.11.6, root devDependencies `vite@8.3.8`
  (CSS Modules build example, vite/client types); Section 2.11.8, acme-orders
  devDependencies `dom-accessibility-api@0.7.1`. versions.md: new dom-accessibility-api
  row, Vite row note, a "Standards used in Chapter 2.11" table (WCAG 2.2, accname 1.2,
  APG).
- Lab (Part plan files plus additive changes): ui/tokens.css (imported by main.tsx),
  ui/Button, ui/Field (render prop with useId ids, aria-invalid, aria-describedby),
  ui/Dialog (on `<dialog>`), each with a .module.css and a test; additions:
  ui/contrast.ts + tokens.test.ts (WCAG contrast of declared token pairs, light and
  dark), test/a11y.ts, test/css-modules.mts. Refactor: ProductCard/ProductList/CartLines
  buttons -> Button (names unchanged); Cart gets a heading and a "Clear cart" Dialog
  (focus to the heading after clearing); CheckoutForm fields -> Field, SubmitButton ->
  Button (the 2.8.4 promise). One existing assertion changes: CheckoutForm.test's
  `.field-error` text check reads the fields' accessible descriptions instead (same
  messages). CheckoutForm stays compiler-skipped; compiler.test.ts unchanged.
- Verification 2026-11-25: fetched APG button, dialog-modal, tabs, keyboard interface
  and names-and-descriptions; accname 1.2 (Working Draft 2026-11-04); MDN dialog,
  inert, :focus-visible, aria-errormessage; react.dev common components and useId (the
  legacy accessibility page is "no longer updated", not cited); Vite features (CSS
  Modules, Client Types) and shared options (css.modules via postcss-modules,
  css.transformer default "postcss"); WCAG 2.2 Recommendation (2024-12-12) and the
  Understanding pages for 2.4.7, 1.4.3 (luminance formula, 0.04045), 3.3.1, 4.1.2, plus
  levels of 1.3.1, 1.4.11, 2.1.1, 2.1.2, 2.4.11, 2.4.13, 2.5.8, 3.3.2, 4.1.3. Scratch
  probes (session scratchpad, deleted): roles/names of ~30 elements; hiding (aria-hidden,
  hidden, inert); happy-dom dialog and keyboard limits; React autoFocus attribute;
  Chrome 158 dialog focus; Vite 8.3.8 CSS Modules build (`._button_1v8wv_1`, identical
  across builds) and vite/client typing (misspelled key type-checks); Node CSS hook
  variants. Unverified items are listed in the plan, section 6 (live-region insertion
  timing, Using ARIA first-rule wording, WCAG 2.5.3, aria-errormessage support, Vite
  `build({ write: false })` shape, element selectors in modules, `composes:`,
  inspector names, closedby/requestClose support, compiler on the new components, lab
  build output, further-reading URLs).

## 2026-11-25 — Section 2.11.1 why this matters

- Scenario facts are cited to official pages fetched 2026-11-25 instead of stated bare:
  a `div` is not focusable by default (MDN `tabindex`: not in the default-focusable
  list; its example marks a plain div "not tabbable"); removing focus styles makes
  keyboard navigation inaccessible for sighted users (MDN `:focus-visible`); equal
  specificity means the later declaration wins (MDN Specificity). WCAG 2.2 status and
  date (Recommendation, 12 December 2024) and accname 1.2 (Working Draft, 04 November
  2026) re-fetched for the version box. No legal or statistical claims made.
- Version box lists the plan's packages plus the three standards as documents used.
  Prose 348 words (ceiling 350). No terms, no examples.

## 2026-11-25 — Section 2.11.2 semantics and roles

- Installed dom-accessibility-api 0.7.1 (`npm install -E -D`) in the root
  devDependencies; package.json and package-lock.json committed; the versions.md row
  notes the install and the GitHub README source.
- examples/2.11/a11y.ts adds two things beyond the plan's helper list, both additive:
  an exported `describe(el)` that prints `role "name"` plus a few states (`expanded`,
  `pressed`, `sort`, `rowcount`, `rowindex`, `disabled` via `isDisabled`) and
  `(description)`; `accessibilityTree` uses it. Roles `presentation`/`none` are treated
  as no role when listing. 2.11.3 and the lab copy the file as is.
- Library vs spec, shown with real output and a `::: version` note: dom-accessibility-api
  0.7.1 maps every `section` to `region` (HTML-AAM Working Draft 2026-10-26: unnamed
  section -> generic), a `header` inside `article` to `banner` (HTML-AAM: sectionheader),
  and keeps `row`/`cell` (and `rowgroup`) under a `table role="presentation"` (WAI-ARIA
  1.2: required owned elements inherit presentation). The section teaches the helper as
  an approximation; examples name every section they rely on.
- W3C "Using ARIA" fetched 2026-11-25: it is now a Discontinued Draft (24 February 2026)
  that asks to be cited only as abandoned work, so the "first rule of ARIA" is not
  cited; the text states native-first as an opinion backed by the APG naming rule
  "prefer native techniques" (fetched).
- Browser inspector named from the Chrome DevTools accessibility reference (fetched
  2026-11-25): Elements panel, Accessibility tab, "Show accessibility tree". Firefox not
  named (not verified).
- Accessibility tree gets a glossary row (allowed by the plan). Pages fetched 2026-11-25:
  WAI-ARIA 1.2 (Recommendation 2023-06-06; tree, landmark, presentation inheritance,
  ARIA does not change native behavior), HTML-AAM (section, header, aside, div, a,
  fieldset, table mappings), APG button pattern, APG names and descriptions, MDN button
  element (default type submit, disabled not focusable), MDN ARIA button role (tabindex
  0 plus Enter/Space handlers), MDN aria-rowcount, Chrome DevTools accessibility
  reference.

## 2026-11-25 — Section 2.11.3 names and errors

- examples/2.11/a11y.ts is extended by appending `describeField(el)` (role, name,
  `invalid=` from `aria-invalid`, description) instead of changing `describe`, so the
  full listing in Section 2.11.2 stays a correct prefix of the file and the 2.11.2
  example outputs are unchanged (re-run and compared byte for byte). The lab copies the
  file with this function.
- Library/DOM vs spec, shown with real output and a `::: version` note: happy-dom
  21.0.4's `HTMLInputElement.labels` collects every `label[for=id]` by id string, so
  with a duplicated id both inputs get both labels in dom-accessibility-api 0.7.1
  ("Billing e-mail Shipping e-mail"); HTML (WHATWG forms, MDN `<label>`, fetched
  2026-11-25) makes `for` label only the first element with that id. The example also
  prints `label.control` (happy-dom uses getElementById, spec-correct), which the text
  tells the reader to trust.
- Plan's mistake items split: the colour-only error is the mistake example
  (names-broken-error.tsx); the unlinked error `<span>` is what-if (c) in
  names-what-ifs.tsx and the mistake text points to it (no duplicate example).
- Live regions: both `role="alert"` and `role="status"` are rendered empty on the first
  render and only their text changes (MDN ARIA live regions: establish the region
  before updating). No announcement is claimed; the text says wording and timing vary
  (MDN). Implicit values cited from WAI-ARIA 1.2 (alert: assertive, atomic true; status:
  polite).
- aria-errormessage: WAI-ARIA 1.2 and MDN fetched; neither states support, so the text
  recommends `aria-describedby` as an opinion with a reason. MDN aria-invalid also says
  not to mark empty required fields before a submit attempt (WAI-ARIA 1.2 agrees).
- WCAG 2.5.3 Label in Name (A) fetched on the day, so what-if (a) cites it. Also
  fetched 2026-11-25: accname 1.2 (Working Draft 2026-11-04; 4.3.2 order and 4.2
  description order), WAI-ARIA 1.2 (aria-describedby, aria-invalid, aria-errormessage,
  alert, status), WCAG 2.2 Understanding 3.3.1, 3.3.2, 4.1.2, 4.1.3 (lists overused
  alerts as a failure), APG names and descriptions, react.dev useId and common
  components (htmlFor, aria-*, id with useId), MDN live regions, aria-invalid,
  aria-errormessage, `<label>`.
- Glossary rows added beyond the owned term (allowed by the plan): accessible
  description, live region, useId. Prose 544 words (ceiling 550).

## 2026-11-26 — Section 2.11.4 focus and keyboard

- Pages fetched 2026-11-25/26: APG keyboard interface practice (roving tabindex steps,
  aria-activedescendant, "always a component that is active", focus to body otherwise,
  avoid positive tabindex, visible focus), APG tabs pattern, MDN tabindex, MDN
  `:focus-visible`, MDN `HTMLElement.focus()`, react.dev common components (tabIndex),
  WCAG 2.2 Recommendation (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 marked New, 1.4.11) and
  Understanding 2.4.3 (failure F44: tabindex order that does not preserve meaning) and
  2.4.11 (sticky headers, scroll-padding technique C43). The 2.4.3 pages were fetched
  with curl after WebFetch hit a usage limit.
- happy-dom 21.0.4 moved `document.activeElement` to `body` when the focused button was
  removed (focus-after-remove what-if (a)), matching the APG's description of browsers.
  The section does not claim where the next Tab goes in a browser (browsers keep a
  sequential navigation starting point; not verified), only that focus is lost.
- Section 2.11.3 promised focusing the first invalid field: added as what-if (d) in
  focus-what-ifs.tsx (flushSync, then focus `[aria-invalid="true"]`), beyond the plan's
  (b) and (c); additive.
- What-if (a) lives in focus-after-remove.tsx (a `manageFocus` prop) as the plan's
  smallest-example entry says; focus-what-ifs.tsx holds (b)-(d). (b) prints DOM order and
  tabIndex only; the browser order is stated from MDN, no Tab output claimed.
- The tabs example uses automatic activation and needs no flushSync: the tab buttons
  already exist, so the handler calls `focus()` directly after `setSelected`.
- focus-visible.css (not run) shows the broken `*:focus { outline: none }` in a comment
  and the `:focus-visible` fix; no headless output is claimed for CSS.
- Glossary: roving tabindex gets a row (allowed by the plan) besides the two owned terms.
- The 2.10.7 virtualization forward reference was honored in 2.11.2 as the plan assigns;
  nothing added here. Prose 497 words (ceiling 500).

## 2026-11-26 — Section 2.11.5 dialogs

- The dialog component lives in its own module, examples/2.11/confirm-dialog.tsx (no
  output), imported by dialog-basics.tsx and clear-cart-dialog.tsx; additive to the
  plan's file list. dialog-what-ifs.tsx defines its own variants.
- ConfirmDialog's effect has no cleanup: it calls `showModal()` when `open` is true and
  the element is closed, `close()` when `open` is false and the element is open, and
  restores focus to the remembered opener only if it is still connected (otherwise the
  parent chooses, e.g. the cart heading). Reason: the HTML standard queues the `close`
  event as a task, so a cleanup that calls `close()` during Strict Mode's re-run would
  deliver a stray `close` (and `onClose`) after the dialog reopened; without cleanup the
  re-run sees the dialog open and does nothing. Not verified in a browser; the lab
  (2.11.8) should probe it under Strict Mode in the dev server.
- HTML standard (interactive-elements, fetched 2026-11-26): showModal records the
  previously focused element, runs the dialog focusing steps and honours `autofocus`;
  close() restores focus to that element and queues `close` as a task; cancel is fired
  with cancelable set to canPreventClose. This documents focus return, which the plan
  said MDN does not; the section cites the standard and still restores focus in code
  (portable, testable, allows a fallback). happy-dom 21.0.4 dispatches `close`
  synchronously (differs from the standard), stated in the text.
- `requestClose()`/`closedby` support from MDN browser-compat-data (bcd API, fetched
  2026-11-26): requestClose Chrome/Edge 134, Firefox 139, Safari 18.4; closedby
  Chrome/Edge 134, Firefox 141, Safari 27.3 (beta). Named only in a version note.
- The second mistake (no focus fallback after the opener unmounts) is shown as
  `focusHeading false` in clear-cart-dialog.tsx: happy-dom leaves focus on the hidden
  "Yes, clear cart" button (printed with "(hidden)"); the text does not claim where a
  browser puts focus.
- react.dev common components (fetched 2026-11-26) lists `onCancel`/`onClose` for
  `<dialog>` and does not mention `autoFocus`; the autoFocus claim rests on the plan's
  probe and what-if (a)'s real output (no attribute written). Pages also fetched: MDN
  `<dialog>`, APG dialog (modal) pattern.
- Glossary rows (allowed by the plan): modal dialog, inert. Prose 499 words (ceiling
  500).

## 2026-11-26 — Section 2.11.6 CSS Modules

- Installed `vite@8.3.8` (`npm install -E -D`) in root devDependencies; package.json,
  package-lock.json and the versions.md Vite row (dated) updated. No plugin needed.
- Pages fetched 2026-11-26: Vite features (CSS Modules, Lightning CSS, Client Types, CSS
  code splitting), shared options (css.modules passed to postcss-modules, sub-option
  types only, no documented generateScopedName default; css.transformer default
  "postcss", experimental; css.lightningcss.cssModules), build options (build.write
  default true, "false" disables writing; cssMinify default 'lightningcss'), JavaScript
  API (`build(inlineConfig)` returns `Promise<RolldownOutput | RolldownOutput[] |
  RolldownWatcher>`; `configFile: false` disables config resolution); css-modules
  README and docs (local by default, composition.md, naming.md recommends camelCase);
  postcss-modules README (`:global`, scopeBehaviour). Not taught (budget): `composes`,
  localsConvention.
- Discrepancy logged: the css-modules get-started page says "Vite supports CSS Modules
  through Lightning CSS"; Vite's own docs and the real 8.3.8 build use PostCSS by
  default (Lightning CSS only minifies: `bold` became `700`). The section follows Vite's
  docs and the real output.
- build-css-modules.mts uses `build({ root, configFile: false, logLevel: "silent",
  build: { write: false } })`, narrows the union with `"output" in result`, prints the
  CSS asset and only the class-map literal from the minified chunk (regex). Output
  (file names and scoped names `_badge_1c3bw_2`) was identical across two builds and
  when the folder was copied to another absolute path; Legacy.module.css (an element
  selector and `:global(.badge)`) proves both stay unscoped in the real build.
- The class names in examples are camelCase-safe single words (css-modules naming
  recommendation), unlike the plan's probe `primary-variant`.
- What-if (c) lives in badge-typo.tsx (its own variant map with `styles.canceled`); the
  fix is an `assert.deepEqual` over variants with no class, shown failing (real
  AssertionError). `satisfies Record<Status, string>` was not used: with
  noUncheckedIndexedAccess every lookup is `string | undefined`, so it cannot catch a typo.
- What-if (b) lives in late-hook.tsx (imports the hook first). Error output is trimmed
  with `sed -n` and the absolute repository path removed with `sed "s|$PWD/||"`; the
  commands shown include those filters.
- examples/2.11/broken/ created (tsconfig.json extends ../../tsconfig.react.json and
  includes only its own files, so css-modules.d.ts is absent): css-no-types.ts -> TS2307.
- Comparison table: claims limited to definitions and react.dev (`style` for dynamic
  values); runtime CSS-in-JS cost stated as opinion; Server Components forward
  reference phrased "Part 03 discusses styling with Server Components".
- Only CSS Modules is bold/glossary; cascade, specificity and scoped class name are
  glossed in passing. Prose 450 words (ceiling 450).

## 2026-11-26 — Section 2.11.7 tokens and primitives

- Pages fetched 2026-11-26: WCAG 2.2 Understanding 1.4.3 (formula: RsRGB = R8bit/255,
  threshold 0.04045, coefficients 0.2126/0.7152/0.0722, (L1 + 0.05) / (L2 + 0.05), 1 to
  21, do not round, 0.03928 before May 2021 with no practical effect) and 1.4.11 (3:1
  for UI components and focus indicators; boundaries needed only when nothing else
  identifies the control); MDN Using CSS custom properties, `var()` (Baseline widely
  available since April 2017), `prefers-color-scheme` (widely available since January
  2020), `<button>` (type defaults to submit for form-associated buttons); react.dev
  forwardRef (not needed in React 19), React 19 blog "ref as a prop", Passing Props
  ("use spread syntax with restraint").
- The realistic token check passes as shipped; the failing pair is produced by what-if
  (a) through a command-line override (`--color-muted-text=#7c7c7c`) instead of a
  failing pair in tokens.css that a later what-if fixes (plan said both; one mechanism
  keeps the file correct for the lab to copy).
- check-tokens.mts resolves `var(--x)` chains (semantic tokens reference raw ones) rather
  than reading only literal `--name: #hex` pairs; dark = light map, then the dark block,
  then command-line overrides.
- The section adds a small examples Button (Button.tsx + Button.module.css, semantic
  tokens only, `ComponentProps<"button">` so `ref` passes through by spread) because the
  helper must prove roles, names and focus survive the primitive; primitives.tsx renders
  it inside 2.11.5's ConfirmDialog. Field and Dialog are described only (lab builds them).
  Field API choice: render prop (children function), compound components named as the
  alternative.
- What-if (b) is a real `grep` of `*.module.css` for hex literals (finds 2.11.6's
  StatusBadge colours). The mistake (step 7) is what-if (c) of the plan: button-type.tsx
  (happy-dom 21.0.4 submits the form on `click()` of a button with no type: submits=1).
- No glossary rows for CSS custom property, contrast ratio or relative luminance (glossed
  inline as the plan says). Prose 483 words (ceiling 500).

## 2026-11-26 — Section 2.11.8 lab: design-system primitives

- Installed `dom-accessibility-api@0.7.1` (`npm install -E -D`) in acme-orders;
  package.json and package-lock.json committed. The output's folded line had a trailing
  space after `npm install-scripts`, removed in the book (whitespace only).
- CSS hook moved to acme-orders/web/test/css-modules.mts (copy of
  examples/2.11/css-modules-hook.mts); `test` and `test:compiled` load it with
  `--import` before their other flags (`test:compiled`: css-modules first, then
  react-compiler; disjoint extensions, verified). dom.ts keeps only happy-dom setup.
  OrderDetails' lazy CSS still loads as an empty module. Extends the Chapter 2.7 CSS
  decision as the plan says.
- Open item from 2.11.5 resolved: the Dialog primitive keeps NO effect cleanup.
  Dialog.test.tsx counts `HTMLDialogElement.prototype.showModal`/`close` (t.mock.method,
  calls through) and onClose under StrictMode (render() always wraps in StrictMode):
  open on update {1,0,0}; close() {1,1,1}; close via prop {1,1,1} (onClose also runs
  then, documented); mounted open then unmounted {1,0,0} with no dialog in the document.
  Probe (not pasted): adding a cleanup `if (dialog.open) dialog.close()` failed only the
  mounted-open test with {showModal 2, close 2, onClose 1}; the other three passed
  because Strict Mode re-runs effects on mount only. Headless Chrome 158.0.8127.38 probe
  (scratchpad, Vite dev-mode build of React 19.3.1 + StrictMode, vite preview,
  --dump-dom): the real Dialog mounted open stayed open with onClose 0; the cleanup
  variant ended closed with one stray onClose; after unmount `:modal` matched nothing
  and an outside button took focus. Stated in the text as a probe outside the lab.
  The text does not quote the failing numbers (no saved file); it describes the result.
- Confirm button named "Yes, clear cart" (as in Sections 2.11.5 and 2.11.7), not the
  plan's "Clear cart", so the opener and the confirm button have distinct names.
- The clear-cart Dialog is rendered after the Cart `<section>`, not inside it: a modal
  dialog shows in the top layer wherever it sits, and keeping its `<p>` out of `.cart`
  leaves the existing `.cart p` assertions (Cart.test, App.test) unchanged.
- Cart: `<section aria-labelledby>` + `<h2 tabIndex={-1}>` named "Cart" via useId;
  confirm uses flushSync (setConfirming(false) + cleared) then focuses the heading.
- Field API: `children(control)` with `{ id, "aria-describedby", "aria-invalid" }`;
  hint rendered before the control, error after; description order hint then error.
  Checkout uses no hints. CheckoutForm's local type `Field` renamed `FieldName`.
- Tokens: added --gray-500, --space-1, --font-size-sm, --focus-ring-width,
  --color-border, --color-error-text, --color-backdrop, `color-scheme: light dark` and a
  body rule; tokens.test.ts checks 7 pairs per theme (text, muted, error, action,
  danger at 4.5; focus ring and border at 3). A probe with --color-border on gray-400
  failed (2.54 < 3); the book only says a failing pair names itself and its ratio.
- Button.module.css: min-height 2.25rem with a comment citing WCAG 2.5.8 (24 px,
  verified in the plan). Field.module.css says "never colour alone" without citing
  1.4.1 (not verified).
- Changed earlier assertion: CheckoutForm.test's first test reads accessible
  descriptions (helper `errors()`) instead of `.field-error` text; same messages. New
  tests: Button 3, Field 3, Dialog 4, tokens 2, Cart 2, CheckoutForm 1 (111 total).
  compiler.test.ts unchanged and passing (Button, Field, Dialog compile).
- The 2.10 virtualized table was not touched (its accessibility reference was honored in
  2.11.2). The failure `role="alert"` and placed message in CheckoutForm unchanged.
- Book code verified byte for byte with a script (14 full files, 11 excerpts, and the
  two copied files' bodies equal the examples from line 4). Build outputs identical
  across two runs except "built in" duration. Prose 593 words (ceiling 600).

## 2026-11-26 — Section 2.11.9 clinic

- Item 1 verified on MDN "ARIA live regions" (fetched 2026-11-26): "Establish the live
  region before updating its content ... The most reliable way to ensure that live
  regions are registered is to include them in the initial markup", and a note that
  `role="alert"` is usually announced even when injected with its message (not in the
  specification). So the clinic case uses `role="status"`; the example reports, per
  update, whether a status region was inserted with its text or an existing one changed
  (a structural check, not a screen-reader simulation; the text says so).
- `checkIdRefs(root)` added to examples/2.11/a11y.ts (aria-labelledby and
  aria-describedby only; returns one line per id with no element in the document). The
  lab copy acme-orders/web/test/a11y.ts (Section 2.11.8, already written) is NOT updated:
  acme-orders unchanged in this section.
- The id-refs case shows the logged library deviation again (unnamed `section` listed as
  `region ""`); the text says a browser exposes no landmark there (HTML-AAM, Section
  2.11.2).
- Disabled case: dom-accessibility-api 0.7.1 `isDisabled` also reports `aria-disabled`
  ("disabled" in both lines); happy-dom 21.0.4 does not focus a disabled button
  (focusable false), matching MDN `disabled` ("cannot receive focus"). APG button
  pattern fetched 2026-11-26: "When the action associated with a button is unavailable,
  the button has aria-disabled set to true." Preferring validation on submit is stated
  as an opinion with a reason.
- Inspector wording reuses Section 2.11.2's (Chrome Elements, Accessibility tab). No
  audit tool named. Prose 340 words (ceiling 350). No terms.

## 2026-11-26 — Section 2.11.10 exercises

- Six exercises as planned (ex-names, ex-quantity-field, ex-disclosure, ex-token-gate,
  ex-vertical-tabs, ex-audit), solutions in examples/2.11/solutions/; probe results in
  course/plans/chapter-2.11.md under "Exercise solution notes (2.11.10)".
- Challenge 1 is the vertical tab list (the plan allowed a listbox-style menu instead):
  it reuses 2.11.4's roving tabindex without new roles. `aria-orientation` is not taught,
  so the exercise does not require it.
- ex-token-gate.mts takes the tokens file as an argument and checks one `:root` block
  (no dark theme), so the failing pair comes from the given file only.

## 2026-11-26 — Section 2.11.11 interview

- The plan's ten questions, in order. Two emphases folded in without new questions: Q5
  opens with SPA focus placement (content changes without page loads, so code decides
  where focus goes), and Q9 ends with design-system governance and versioning (tokens as
  a public API; forward reference to Chapter 9.10). "Semantic versioning" is not in the
  glossary, so the answer says "versioned releases" instead.
- No audit tool is named (its official page was not verified); Q10 forward-references
  Testing Library (Chapter 10.5) and browser tests (Chapter 10.6), neither needed to
  answer.
- All 29 non-lab example runs of 2.11.2-2.11.9 were repeated; outputs matched. Answers
  are 80-83 words (average 81) to fit the 1,050 ceiling (1,046 prose words). Follow-up
  notes are in course/plans/chapter-2.11.md.

## 2026-11-26 — Section 2.11.12 quiz

- Nine questions (plan count), three "what does this print" files in examples/2.11/quiz/:
  q1-names.tsx (`describe` for a button with `aria-label` over different content, a
  textarea with both `aria-labelledby` and `aria-label`, a wrapped input with a
  placeholder, a `div` with `role="button"`); q2-dismiss-focus.tsx (focus after
  dismissing alerts with a handler that focuses the previous row, else the heading, and
  without one); q3-contrast.ts (contrastRatio for gray-400 text on white and blue-600
  focus ring on gray-900, PASS/FAIL against 4.5 and 3). Each was run three times with
  identical output.
- A first q1 draft used `title` instead of a placeholder: dom-accessibility-api 0.7.1
  then also returned the title as the description (`textbox "Promo code" (Promo code)`),
  a library detail the chapter does not teach, so the wrapped label replaced it.
- Not quizzed, to stay at 146 prose words (ceiling 150): live regions, `aria-disabled`,
  the CSS test hook and `--import`, the Button `type` default (interview and clinic cover
  them). No glossary rows (no new terms). Answer notes in the chapter plan.

## 2026-11-26 — Section 2.11.13 (summary, cheat sheet, further reading)

- The cheat sheet writes a small inline `Field` (render prop with one `useId`, as Section
  2.11.7 describes) because examples/2.11/ has no Field file; it reuses Button.tsx,
  confirm-dialog.tsx, a11y.ts, contrast.ts and tokens.css rather than copying them. It
  imports CSS, so it runs with the css-modules-hook `--import`.
- Further reading: 7 bullets (ceiling 8), grouping 16 pages; added beyond the plan's list
  (all taught in the chapter): Understanding 1.4.3, WAI-ARIA 1.2, APG keyboard-interface,
  MDN inert, MDN live regions, MDN custom properties. All fetched with WebFetch on
  2026-11-26. No glossary rows (no new terms).

## 2026-11-26 — Section 2.11.14 answer key

- The vertical-tabs solution sets `aria-orientation="vertical"` on the tablist, and its
  test asserts it. Section 2.11.10 (decision of the same date) left the attribute out
  because it is not taught; the WAI-ARIA APG tabs pattern
  (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/, fetched 2026-11-26) says a vertically
  oriented tablist "has the property aria-orientation set to vertical" (default
  horizontal), so the model solution follows the pattern and the Answer Key explains it
  in one sentence with the link. The exercise text is unchanged.
- Solutions are self-contained files in examples/2.11/solutions/ importing only
  ../dom.ts, ../a11y.ts and ../contrast.ts (no CSS, so no hook flag). ex-token-gate.mts
  reads every declaration of the given file into one map (a later declaration wins), so
  it is meant for a single-theme file such as ex-tokens.css; only that run is shown.
- Code and output were inserted by a generator script from the files and real runs;
  three generations were byte-identical. Test-runner durations are stripped with the
  same `sed`/`grep` pipeline as Section 2.10.14.
- Last section of Part 02: progress.md "Next:" holds only a section number, so it is set
  to 1.1.1; the section log notes that the chapter 2.11 review and the Part 02 review
  come first. Chapter 2.11 stays "in progress". No glossary rows (no new terms).

## 2026-11-26 — Chapter 2.11 review

Findings and details: reviews/chapter-2.11.md. Decided automatically (fully automatic
mode, 2026-11-18). Chapter total 6,989 prose words (was 6,582). All run commands re-run
twice after the fixes; differences only for build duration and the lab's earlier-state
test counts (96, 111), both reproduced. 83 file and excerpt blocks match their files.
MDN dialog, :focus-visible, custom properties, APG tabs and vite.dev features re-fetched.

- Applied: acme-orders/web/test/a11y.ts gains `checkIdRefs` (equal to the examples file
  below its header; 2.11.8 excerpt unchanged) and web/src/a11y.test.tsx checks the app
  loaded, after a failed checkout and with the dialog open; no real broken reference
  found, mutation probe fails as expected; shown in 2.11.9; 112 tests.
- Applied: 2.11.10 vertical-tabs exercise asks for the list to be marked vertical per
  the APG tabs pattern (consistent with the Answer Key's aria-orientation).
- Applied: 2.11.4 tabpanel tabIndex 0 qualified per the APG (first content not
  focusable).
- Applied: 2.11.6 over-long, unclear Legacy.module.css line reworded and wrapped.
- Applied (depth, steps 7-9): 2.11.2 ARIA upkeep and role queries; 2.11.3 error id
  replacing the hint, status vs alert; 2.11.4 positive tabIndex mistake, test stops
  per key; 2.11.5 closed-dialog cost, test each close path; 2.11.6 no shared values,
  class map ships, hook for variant tests; 2.11.7 misspelled var() falls back silently
  (MDN). Interview Q10 names a11y.test.tsx.
- Declined: re-pasting 2.11.8 Step 10 with 112 tests (lab end-state snapshot).
- Declined: renaming the lab copy's header (breaks the 2.11.8 excerpt).
- Declined: longer interview answers (no budget left).
- Declined: wrapping 2.11.13 URL lines (single URLs).

## 2026-11-26 — Part 02 review

Findings: reviews/part-02.md. Decided automatically (fully automatic mode, 2026-11-18).
All checks pass after the fixes: check-book, check-refs (0 broken, 94 forward),
typecheck:examples; in acme-orders npm test and test:compiled (112 pass), typecheck,
build:web. Prose total 76,602 words (each chapter 5,500-7,000), above the 70,600
target as the 2026-11-18 budget decision allows.

- Applied: glossary rows for 13 terms the book defines but the glossary lacked (tsx,
  bundle, chunk, FormData, submitter, schema, coercion, issue (Zod), shallow comparison,
  memoization, Rules of React, focus ring, top layer); glossary re-sorted
  alphabetically, no row text changed.
- Applied: forward references for "event handlers" in 2.1.6 and the 2.1.13 Answer Key
  (Section 2.3.2); `aria-label` explained in one sentence in 2.2.2 (Chapter 2.11),
  words traded in the same paragraph (2.2 stays at 7,000); 2.7.6 bundle definition
  marked as a refresher of Chapter 1.8.
- Applied (leftover from the 2.2 review): examples/2.1/solutions/ex-order-summary.tsx
  and ex-pure.test.tsx no longer import acme-orders/; they carry the same Money and
  formatMoney copy as examples/2.2/solutions/ex-order-summary-dl.tsx. Re-run; 2.1.13
  code and output replaced with the files and real runs (ex-order-summary output
  unchanged; test durations differ). 2.1.9 exercise text says to copy the definitions.
- Declined: forward reference for "mounted" in 2.2.2 (defined next section, plain
  English, chapter at cap); change to 2.8.6's schema refresher (already cites 1.12).
- For the Part 01 plan (binding): Chapter 1.2 owns "side effect". It moves the glossary
  row from 2.1.6 to its own section, keeps a definition compatible with 2.1.6 (a change
  visible outside the function: module-level variable, received object, DOM, logging,
  requests), and the Part 01 review adds "(see Section 1.2.x)" to 2.1.6, which stays a
  refresher. Likewise Chapter 1.8 owns bundle and chunk (glossary rows now at 2.7.6)
  and Chapter 1.12 owns schema (row at 2.8.6): move the rows and add section
  references in 2.7.6 and 2.8.6. The Part plan 02 section 1 constraints also stand:
  no Part 01 files under acme-orders/web/, and a refactor note if Part 01 adds shared
  money/order modules in acme-orders/src/.
- No other item was logged "for the Part 02 review".

## 2026-11-26 — Part 02 complete

- All 11 chapters complete; Part 02 review in reviews/part-02.md (no open items).
- Final checks: check-book (book/02-react, 144 files) clean; check-refs 0 broken
  (94 forward references to unwritten Parts); typecheck:examples passes; acme-orders
  npm test and test:compiled 112/112, typecheck and build:web pass.
- Prose 76,602 words (each chapter 6,860-7,000), above the 70,600 target as allowed
  by the 2026-11-18 budget decision.
- scripts/build-pdf.sh could not build the PDF: XeLaTeX is not installed (BasicTeX
  needs the author's admin password). The Part 02 PDF (build/part-02.pdf, 804 pages,
  not committed; build/ is gitignored) was produced instead with Pandoc to HTML and
  headless Chrome from the committed book files.
- Next: Part 01 (write-part 01). Its plan must honour the ownership notes logged in
  this file ("side effect", "bundle", "chunk", "schema") and the constraint that
  Part 01 labs create no files under acme-orders/web/.

## 2026-11-29 — Book website (site/)

- Added site/: a Next.js 16.4.6 static export that renders book/ (React 19.3.1,
  TypeScript 6.0.3, Shiki 4.6.0, Pagefind 1.6.0). Architecture and trade-offs:
  site/ARCHITECTURE.md. It reads book/, course/outline.md and course/glossary.md at
  build time and never changes them.
- URLs: one page per section, /book/2-1/04-props-and-children/; chapter segments use
  dashes because next/link drops the trailing slash from "/book/2.1".
- Book fix found by the site's tests: Section 2.5.10 had `<TenantProvider>` and
  `<Disclosure>` in prose outside code spans; Pandoc and browsers read them as HTML
  tags, so they vanished from the PDF. Both error messages are now code spans.
- Rule for authors: angle-bracket component names in prose always go in code spans.
- .github/workflows/site.yml deploys to GitHub Pages, manual trigger only.

## 2026-12-01 — Push and notify after every chapter

- The author asked to receive every finished chapter, committed and pushed to GitHub,
  in the Claude mobile app. write-chapter now pushes (`git push origin HEAD`, never
  forced) after the chapter commit and sends one PushNotification with the chapter,
  word count, commit and the website link; write-part does the same for the Part.
- .github/workflows/site.yml now also runs on pushes to main that change book/,
  course/outline.md, course/glossary.md or site/, so each pushed chapter is readable
  at https://nabil-sannaghi.github.io/FullStack-course-by-folder/ a few minutes later.
- Long Parts can run as cloud sessions (`claude --cloud`) so work continues while the
  author's Mac is off; all state is in committed files, so any session can resume.

## 2026-12-01 — Part 01 plan (draft, awaiting approval)

Plan: course/plans/part-01.md. Key decisions:

- Chapter order unchanged (1.1-1.12); TypeScript chapters stay last. Chapters 1.1-1.9
  use a small TypeScript subset with one-line explanations (annotations, object shapes
  with `type`/`interface`, literal unions, `as const`, `import type`, type arguments to
  built-in generics, `unknown` checked with JavaScript checks, `if (result.ok)` on the
  1.7 Result type). They avoid declaring generics, conditional/mapped/template literal
  types, utility types beyond reading `Record`/`ReadonlyArray`, type predicates,
  `never` checks, `satisfies`, `as`/`!` assertions, branded types and declaration
  files until 1.10-1.12. Enums, value namespaces, parameter properties and decorators
  never appear in runnable code (`erasableSyntaxOnly`).
- Ownership moves required by the Part 02 review: side effect to 1.2; bundle and chunk
  to 1.8; schema to 1.12. Additional choices: 1.12 owns type guards (type predicates)
  and assertion functions, because Section 2.4.7 cites "A type guard (Chapter 1.12)";
  1.10 owns narrowing and discriminated unions. 1.4 owns "type coercion" (JavaScript
  sense); the Part 01 review renames the 2.8.6 row "coercion (schema sense)". 1.6 owns
  the general async "race condition"; 2.4.3 keeps its effect-specific row.
- Not re-owned (stay with their Part 02 owner, mentioned in Part 01 with a forward
  reference): memoization and shallow comparison (2.10.3), immutable update and
  structural sharing (2.3.4), code splitting (2.7.6), Vite (2.1.7), tsx (2.1.2),
  Standard Schema, issue (Zod), coercion (schema sense) (2.8.6), Immer (2.9.6).
  Moving memoization to 1.2 (as was done for side effect) is open for the author.
- Part 01 must teach every topic Part 02 cites at chapter level (list in the plan,
  section 1); the Part 01 review turns those references into section references and
  marks Part 02's refreshers (2.1.6, 2.7.6, 2.8.6) with "see Section 1.x.y".
- Lab arc: the framework-free domain core in acme-orders/src/ (`.mts`), no files under
  web/. Milestones: order numbers (1.1), pure pricing (1.2), Order class and read-only
  Proxy view (1.3), shared money and business dates (1.4), order index and generator
  pagination (1.5), async batch import (1.6), errors, retry, cancellation and
  `await using` lock (1.7), public API, exports/imports and `build:core` bundle (1.8),
  LRU and WeakMap caches plus a benchmark (1.9), branded ids and the order state union
  (1.10), Result, typed event bus and generic utilities (1.11), Zod input validation,
  a declaration file and declaration emit (1.12). Part 01 review adds a refactor note
  pointing web/src/domain/ at src/domain/money.mts.
- tsconfig `lib` changes: es2024 to es2025 in the 1.5 lab, esnext.disposable added in
  1.7 (esnext.error if `Error.isError` is used). Probed 2026-12-01 with both applied:
  `npm run typecheck` (web/tsconfig.json sets its own lib) and typecheck:examples pass;
  reverted after the probe.
- Word budget 78,600 prose words: 6,600 per chapter, 6,300 for 1.5 and 1.9, following
  the 2026-11-19 planning rules (about 6,600 target, section budgets as ceilings,
  10-question interviews).
- Versions: every row Part 01 relies on was verified under 30 days ago, so none was
  re-verified or changed. Observed: Node.js 26.14.0 (2026-11-30) is newer than the
  26.13.1 pin and is what the cloud session runs; pin kept pending the author's
  decision (bump, or run Part 01 on 26.13.1). Note added to course/versions.md.

## 2026-12-01 — Part 01 plan approved; fully automatic mode for Part 01

- The author wrote in this session: "You don't need my approved just continue i will
  check everythink well you progress". The Part 01 plan is approved and every Part 01
  chapter plan is approved automatically (recorded in course/progress.md).
- Node.js pin moved from 26.13.1 to 26.14.0 (released 2026-11-30, LTS "Lithium", same
  V8 14.6.202.34; https://nodejs.org/dist/index.json checked 2026-12-01), because the
  sessions writing Part 01 run 26.14.0 and examples must print real output.
- Memoization stays owned by Section 2.10.3; Chapter 1.2 may mention it with a forward
  reference. Reason: Part 02 already teaches and relies on that definition; moving it
  would rewrite a complete Part for no reader benefit.
- nvm lives at /opt/nvm/nvm.sh in cloud sessions: `source /opt/nvm/nvm.sh && nvm use 26`.

## 2026-12-01 — Chapter 1.1 plan (approved automatically)

Plan: course/plans/chapter-1.1.md. Sections (book/01-javascript-typescript/): 1.1.1 Why
this matters, objectives and prerequisites; 1.1.2 Values: primitives and references;
1.1.3 Bindings: let, const, var, hoisting and the temporal dead zone; 1.1.4 Scope,
lexical scope and the scope chain; 1.1.5 Closures; 1.1.6 Stale closures; 1.1.7 Testing
with node:test and node:assert/strict; 1.1.8 Guided lab: per-tenant order numbers;
1.1.9 Common mistakes and debugging clinic; 1.1.10 Exercises; 1.1.11 Interview
questions; 1.1.12 Self-check quiz; 1.1.13 Summary, cheat sheet and further reading;
1.1.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections). No deviation from
  course/plans/part-01.md. Placement choices: node:test and node:assert/strict (owned by
  1.1) get their own short core section (1.1.7) before the lab, because the lab and the
  exercises need them; stale closure gets its own section (1.1.6) because Part 02 cites
  "closures and stale captured values" and its definition must make Sections 2.1.1,
  2.3.3 and 2.4.3 true (a closure keeps bindings; each render's `const` is a new
  binding). The "TypeScript you will see" box is a `::: tip` in 1.1.1 (about 180 words
  of its 500).
- Terms owned exactly as in part-01.md section 3: primitive value, object value
  (reference), copy by value vs copy of a reference (1.1.2); binding (`let`, `const`,
  `var`), hoisting, temporal dead zone (1.1.3); scope, lexical scope, scope chain
  (1.1.4); closure (1.1.5); stale closure (1.1.6); node:test, node:assert/strict
  (1.1.7). Optional rows (writer decides and logs): shadowing, strict mode, environment
  record.
- Budget 6,600 prose words: 1.1.1 500, core 3,000 (550, 550, 500, 600, 450, 350), lab
  500, clinic 350, exercises 200, interview 1,000, quiz 150, summary 200, Answer Key
  700 (ceiling 770). Section budgets are ceilings.
- Lab: creates acme-orders/src/orders/order-number.mts (`createOrderNumberSource`,
  `createTenantOrderNumbers`, closure-held counters, a `Map` of sources per tenant, no
  module-level mutable state, `RangeError` for a bad `start`) and its test; no
  package.json, tsconfig or web/ change. Prototype probed 2026-12-01 and deleted:
  `npm test` 115 tests (baseline 112) and `npm run typecheck` pass.
- Toolchain: compile errors from examples/1.1/broken/ (tsconfig extends
  ../../tsconfig.json; a config outside the repository cannot find `node` types,
  TS2688). Probes recorded in the plan, section 6: TDZ and const messages, `var` loop
  `[ 3, 3, 3 ]`, module `var` not on globalThis, TS2448/TS2454/TS2588, the `switch`
  TDZ that tsc accepts (clinic), node:test failure output for shared module state.

## 2026-12-01 — Section 1.1.1 writing choices

- The "TypeScript you will see" box is written as two prose paragraphs inside the
  `::: tip`, one sentence per feature, instead of a bulleted list: with the seven
  objective bullets, a list would have pushed the section past the 25% bullet limit.
  Content matches course/plans/chapter-1.1.md section 1 and part-01.md section 4.
- The version box drops the optional "ECMAScript 2015" sentence (chapter plan section
  5 allows dropping it when not cited) and keeps one version fact: type stripping is on
  by default in Node.js 26 (`process.features.typescript` printed `strip` on 26.14.0).

## 2026-12-01 — Section 1.1.2 writing choices

- examples/1.1/tenant-defaults.mts uses two functions, `sharedSettingsFor` (the bug:
  returns the one defaults object) and `copiedSettingsFor` (the fix: spread), instead of
  editing one `settingsFor`, so bug, fix and shallow-copy limit run in one file with one
  output; the bug half undoes its edit before the fix half runs.
- examples/1.1/same-contents.mts shows the "same contents" mistake with both
  `Array.prototype.includes` and `===` (a cart duplicate check, the realistic form of the
  bug); the fix compares `sku` with `some` and an arrow function (one-phrase forward
  reference to Chapter 1.2). The text says only that `includes` "also compares objects by
  identity"; its exact algorithm (SameValueZero) is left to Chapter 1.4.
- "binding" is used before Section 1.1.3 defines it, glossed at first use as a name's
  slot with a cross-reference to Section 1.1.3. No optional glossary rows added
  (value, mutation, identity glossed inline, per the chapter plan).

## 2026-12-01 — Section 1.1.3 writing choices

- examples/1.1/hoisting.mts reads each binding early through a small `show(label, read)`
  helper (arrow functions, one-phrase forward reference to Chapter 1.7 for try/catch)
  instead of direct top-level reads, because tsc 6.0.3 rejects direct early reads in
  the type-checked examples folder (TS2448/TS2454 for `let`/`const`, and TS2454 even
  for the early `var` read). The direct top-level read is shown as a compile error
  from examples/1.1/broken/tdz-read.mts, as the plan's what-if requires. The file also
  prints `"legacyRate" in globalThis` (`false`) to back the module half of the
  `var`/global-object claim; the classic-script half is stated from MDN's `var` page
  and was probed with `vm.Script(...).runInThisContext()` (`var` -> `true`, `let` ->
  `false`), not shown in the book.
- The runtime `const` reassignment (TypeError) lives in
  examples/1.1/broken/const-reassign.mts, run with `node` (type stripping does not type
  check), so one file gives both the run-time TypeError and the TS2588 compile error
  without a `@ts-expect-error` comment in the typed examples. checkout-config.mts
  therefore shows only the time-not-position point.
- No optional glossary rows added; global object / `globalThis` glossed inline.

## 2026-12-01 — Section 1.1.4 writing choices

- Module-state demonstration uses three files: examples/1.1/module-state-counter.mts
  (the module-level `let`), module-state-reports.mts (a second importer) and
  module-state.mts (entry point, importing both), so two importers visibly share one
  counter in one run.
- The block-scope and implicit-global what-ifs live in
  examples/1.1/broken/out-of-scope.mts, run with `node` (runtime `ReferenceError`s) and
  captured with tsc (TS2304), because the typed examples folder rejects both reads. The
  "top-level `var` in a module is not on `globalThis`" what-if refers back to the
  `false` printed by hoisting.mts in Section 1.1.3 instead of a new run.
- The ECMAScript term "Environment Records" is not named: tc39.es (and MDN) were not
  reachable from this session, and the chapter plan allows naming spec terms only as
  verified. The scope chain is taught in plain words only.
- Optional glossary rows added: shadowing, and "strict mode (JavaScript)" (qualified to
  keep it apart from the existing React "Strict Mode" row, Section 2.1.6). No
  environment record row.

## 2026-12-01 — Section 1.1.5 writing choices

- tc39.es was reachable in this session, so the spec model is named once in plain
  words: "Environment Records" (the section title), the function object's
  `[[Environment]]` internal slot ("the Environment Record that the function was closed
  over") and CreatePerIterationEnvironment for `for (let ...)`, all checked on
  https://tc39.es/ecma262/ on 2026-12-01. Section numbers are not quoted because they
  change between editions.
- No environment record glossary row: the term is used once, in the closure
  definition; factory function and encapsulation are glossed inline without rows.
- The loop what-if and the interview answer refer back to the output of
  examples/1.1/var-loop.mts in Section 1.1.3 instead of re-pasting it (chapter plan).
- The interview callout holds only the question; its answer is the prose paragraph
  right after it, as the plan requires.

## 2026-12-01 — Section 1.1.6 writing choices

- The word "getter" is not used: getter/setter is owned by Chapter 1.3 (part-01.md
  section 3), so the live-read fix is described as "a function returning the current
  value" (`() => currentRates`).
- Two example files beyond the plan's stale-vat.mts and price-quoter.mts:
  stale-whatif.mts (mutating the captured object; the rate as an argument) and
  stale-debug.mts (the step 7 debugging walkthrough, logging the captured value next to
  the current one), so each step has its own real output.
- The testing implication refers to price-quoter.mts (configuration changed between two
  calls, plain output) and to Section 1.1.7 for node:test; no test file here.

## 2026-12-01 — Section 1.1.7 writing choices

- counter.mts prints on import, so examples/1.1/counter-lib.mts exports a copy of its
  `makeCounter` factory without output; counter.test.mts imports it.
- Three separate test files instead of one with a flag: shared-state.test.mts and
  equal-objects.test.mts fail on purpose (each says so in a comment); no npm script runs
  examples/ tests (the root package.json has no `test` script).
- Failing runs are trimmed with `grep` in the shown command (test lines plus the
  comparison or error line), so the pasted output is exactly what the command prints;
  `| head` was rejected because it makes node:test die with EPIPE.
- Checked on nodejs.org/docs/latest-v26.x/api (test.md, cli.md, assert.md) on
  2026-12-01: process isolation is the default (`--test-isolation=process`), tests in one
  file run in one process, default patterns include `**/*.test.{cts,mts,ts}` unless
  `--no-strip-types`, `--test-concurrency` defaults to `os.availableParallelism() - 1`,
  `--test-randomize`/`--test-random-seed` added in v26.1.0 (Stability 1.0, early
  development), `--test-name-pattern` stable; strict-mode `assert.equal` is an alias of
  `assert.strictEqual` (`Object.is`), legacy mode uses `==`. The order-change what-if
  uses `--test-random-seed=1`, which reverses the two tests on Node 26.14.0.

## 2026-12-01 — Section 1.1.8 writing choices

- The lab keeps the plan's API names unchanged. `prefix` is copied into a `const` at
  creation and the text calls it a deliberate snapshot (contrast with Section 1.1.6).
- Steps 2 and 3 show real output with `node --input-type=module -e '...'` run from
  acme-orders/, importing src/orders/order-number.mts, instead of a demo script: the
  plan lets the lab create only the module and its test, and examples/ may not import
  acme-orders code. `--input-type` checked on nodejs.org/docs/latest-v26.x/api/cli.html.
- Five lab tests (112 -> 117 in `npm test`); the RangeError cases share one test with a
  `for...of` over `[0, -1, 1.5]`.
- acme-orders/README.md stays unchanged (plan section 3 left it to the writer).

## 2026-12-01 — Section 1.1.10 exercises

- Six exercises as planned (ex-copy-cart, ex-loop-handlers, ex-id-generator, ex-promo,
  ex-tenant-numbers, ex-scope-sim), solutions in examples/1.1/solutions/; probe results
  in course/plans/chapter-1.1.md under "Exercise solution notes (1.1.10)".
- ex-loop-handlers uses a `let` declared before the loop (the Section 1.1.9 case), so
  the bug is not the `var` puzzle already solved in 1.1.3 and 1.1.5.
- The scope simulator's `Slot` is an interface with an `initialized` boolean, not a
  discriminated union, to stay inside the chapter's TypeScript subset.
- Challenge 1 is a new `createTenantNumbers(prefixFor)` returning `{ next, restore,
  reset }` with a private `Map<string, number>`, not an extension of the lab file
  (examples never import acme-orders).

## 2026-12-01 — Section 1.1.11 interview

- The ten planned questions fit the 1,000-word ceiling only with 80-81-word answers
  (counted with scripts/word-count.mjs's rule: tokens containing a letter or digit), a
  one-line intro ("Follow-up notes: Section 1.1.14.") and short follow-ups. The section
  lands at exactly 1,000 prose words.
- Follow-up notes for 1.1.14 are in course/plans/chapter-1.1.md under "Interview
  follow-up notes (1.1.11)".

## 2026-12-01 — Chapter 1.1 review: author decisions (delegated to the orchestrator)

- Item 9, minor units: the phrase is explained in prose at its first use in the chapter
  (Section 1.1.6, "A quoter that survives a reload": "minor units, the smallest unit of
  a currency such as cents (Chapter 1.4)"); the later use in the Answer Key's
  ex-promo.mts comment stays as is. part-01.md term ownership is unchanged.
- Item 10, exercises that "fix" code the reader does not have: starter files with the
  broken code are added under examples/1.1/exercises/ (ex-copy-cart.mts,
  ex-loop-handlers.mts, ex-promo.mts; type-checked by typecheck:examples, each runs and
  prints the buggy behavior the Answer Key shows). Section 1.1.10 names each file and
  says to copy it into solutions/; the Answer Key says the three solutions start from
  them and that the starter's `createDiscounter` becomes `createStaleDiscounter`. The
  1.1.10 ceiling rises from 200 to 220 prose words (course/plans/chapter-1.1.md).
- Item 11, minor glosses added at first use: `10_000` numeric separator (comment in
  lexical-scope.mts, 1.1.4), `Number.isInteger` (comment in shared-state-fixed.test.mts,
  1.1.7), `label.name` (comment in clinic-switch-tdz.mts, 1.1.9), "regular expression
  (a text pattern)" (1.1.7); 1.1.14 follow-up 8 re-wrapped. Comment-only file changes;
  outputs re-run and unchanged apart from test durations.

## 2026-12-01 — Chapter 1.2 plan (approved automatically)

Plan: course/plans/chapter-1.2.md. Sections (book/01-javascript-typescript/): 1.2.1 Why
this matters, objectives and prerequisites; 1.2.2 Functions as values: first-class
functions, higher-order functions and callbacks; 1.2.3 How "this" is decided: the
binding rules, call, apply and bind; 1.2.4 Arrow functions and lexical "this"; 1.2.5
Pure functions and side effects; 1.2.6 Composition, currying and partial application;
1.2.7 Debounce and throttle; 1.2.8 Guided lab: pure pricing rules; 1.2.9 Common
mistakes and debugging clinic; 1.2.10 Exercises; 1.2.11 Interview questions; 1.2.12
Self-check quiz; 1.2.13 Summary, cheat sheet and further reading; 1.2.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections). No deviation from
  course/plans/part-01.md. Placement choices: `call`, `apply` and `bind` share 1.2.3
  with the `this` rules (they are the explicit rule); arrow functions get their own
  section after the rules; debounce and throttle come last (the only core section that
  needs `setTimeout`, allowed with a one-line explanation by part-01.md section 4).
- Terms owned exactly as in part-01.md section 3: first-class function, higher-order
  function, callback (1.2.2); `this` binding rules, `call`/`apply`/`bind` (1.2.3);
  arrow functions and lexical `this` (1.2.4); pure function, side effect (row moved
  from 2.1.6 with a compatible definition) (1.2.5); function composition (`pipe`),
  currying, partial application (1.2.6); debounce, throttle (1.2.7). Memoization stays
  with Section 2.10.3 (cross-reference only, no `memoize` helper). Dependency injection
  (Chapter 5.3) and test doubles (Chapter 10.2) are named with forward references only.
- Lessons of the Chapter 1.1 review applied in the plan: every exercise that fixes or
  extends code names a starter file in examples/1.2/exercises/ (ex-lost-this.mts,
  ex-impure-coupon.mts, ex-debounce-plus.mts); a table of inline explanations for every
  syntax form and API at first use; later-owned terms (prototype, getter, class, minor
  units, event loop) only with an inline explanation and forward reference; the first
  broken/ command explains broken/, grep and fold.
- TypeScript additions within part-01.md section 4 ("function type annotations"): the
  `this` parameter (`this: Product`) and reading `NodeJS.Timeout`, each with a one-line
  explanation. `new` on a plain function appears only in broken/ (tsc TS7009), because
  TypeScript expects classes (Chapter 1.3).
- Timing: real-timer demos print event order only with wide margins; tests use
  node:test `mock.timers` (stable since Node.js v23.1.0, checked 2026-12-01), with a
  version note in 1.2.7.
- Lab: creates acme-orders/src/lib/pipe.mts (`AmountStep`, `pipe`), src/orders/
  pricing.mts (`subtotalOf`, curried `amountOff`, `shipping`, `isActive`, pure
  `priceOrder`, and `createPricer` with injected `now` and `log`) and both tests; no
  package.json, tsconfig or web/ change. `pipe` is typed on numbers because generics
  are not declared before 1.11; noted for the 1.11 planner, part-01.md unchanged.
  Prototype probed 2026-12-01 and deleted: `npm test` 119 tests (baseline 117) and
  `npm run typecheck` pass.
- Budget 6,620 prose words: 1.2.1 450, core 3,050 (550, 600, 450, 500, 500, 450), lab
  500, clinic 350, exercises 220, interview 1,000, quiz 150, summary 200, Answer Key
  700 (ceiling 770). Section budgets are ceilings.

## 2026-12-01 — Section 1.2.1 version box

The chapter 1.2 version box lists only the pinned versions; the optional sentence on
language editions (arrow functions ECMAScript 2015, `bind` ECMAScript 5) was dropped
because the editions were not verified in the session (chapter plan section 5 allows
dropping it).

## 2026-12-01 — Section 1.2.2 array-method glosses in code comments

To stay within the 550-word ceiling, the inline explanations of `map`, `filter`,
`reduce` (accumulator, initial value), `forEach` and "predicate" are code comments in
examples/1.2/order-filters.mts (the chapter plan allows "a clause or a code comment").
`fn.name`/`fn.length` are not shown. The `reduce` empty-array message, listed as "not
verified yet" in the chapter plan section 6, was probed on Node.js 26.14.0:
`TypeError: Reduce of empty array with no initial value`.

## 2026-12-01 — Section 1.2.3 probes and examples

- "`new` beats `bind`" (chapter plan section 6, not verified yet) was probed on Node.js
  26.14.0 in examples/1.2/broken/new-function.mts: `new` on `Line.bind({ sku:
  "IGNORED" })` printed `Line { sku: 'CUP' }`; tsc reports TS7009 for both `new`
  calls. The claim stays in the section.
- The what-if probes (bound `name`/`length`, partial `bind`, re-binding, `Math.max`
  with `apply` and spread, `map` thisArg) live in a separate examples/1.2/bind-rules.mts
  to keep this-rules.mts short. The method-extraction mistake and the TS2684 prevention
  share one file, examples/1.2/broken/detached-this.mts (a `Cart` with `count(this:
  Cart)`), instead of the plan's `Product.describe` interface.
- pricer-callback.mts names the rate `taxBps` and `price` returns the total plus tax,
  so the outputs are `7200` and `[ 7200, 14400 ]` rather than the plan probe's tax-only
  `[ 1200, 2400 ]`.
- Glossary adds the optional row "`this` parameter (TypeScript)" (chapter plan
  section 2 allows it).

## 2026-12-01 — Section 1.2.4 probes and examples

- Probed on Node.js 26.14.0: `new` on an arrow prints `TypeError: Line is not a
  constructor` (examples/1.2/broken/arrow-new.mts; tsc TS7009); `call`, `apply` and
  `bind` on an arrow all keep the original `this` (examples/1.2/arrow-what-ifs.mts);
  MDN's Arrow functions page states the same.
- The arrow's lack of `this` is cited from the specification (arrows are created with
  a lexical `this` mode, OrdinaryFunctionCreate with lexical-this), not shown further.
- The ECMAScript 2015 edition of arrows could not be confirmed from an allowed source
  (MDN compat data not reachable), so the section says "before arrow functions
  existed" and names no edition. `new.target` is not named (it would need its own
  explanation).
- The what-ifs and the `arguments` gloss share one extra file,
  examples/1.2/arrow-what-ifs.mts (not in the plan's example list).

## 2026-12-01 — Section 1.2.5 glossary move and examples

- The "side effect" glossary row moved from 2.1.6 to 1.2.5 (chapter plan section 2):
  the definition keeps the 2.1.6 meaning (module-level variable, received object,
  page/DOM, logging, requests) and adds writing a file and the local-mutation
  exception; "forbidden during render" became the cross-reference "(rendering: Section
  2.1.6)". Book text of 2.1.6 is unchanged; the Part 01 review adds "see Section 1.2.5".
- The section text says "changing the page on screen" instead of "touching the DOM",
  because Part 01 has not defined the DOM (the glossary row keeps "(DOM)").
- promo-clock.mts prints the impure, clock-reading result (`today:`, `real clock:`)
  next to the fixed-time results; the promotion ended on 2026-11-30, so those two lines
  print `false` on every later run and the text says they depend on the day.
- Extra files beyond the plan's list: examples/1.2/broken/sort-readonly.mts (a
  `readonly Line[]` parameter rejects `sort`, TS2339) and pricing-edge.test.mts (the
  fix for the impure counter: pure `priceOrder` plus `createPricer` with an injected
  recording logger). The impure counter is a node:test file under broken/ so that the
  failing test is never part of a passing example run; its output is trimmed with
  `grep` in the shown command.

## 2026-12-01 — Section 1.2.6 probes and examples

- Probed: `pipe(double, addOne)(5)` prints 11 and `compose(double, addOne)(5)` 12;
  `pipe()(5)` 5. The plan's "reversed pricing pipeline" probe: for subtotal 6000 both
  orders give 5999 (shipping-first adds 499 to 6499, then SAVE5 takes 500), so the
  order bug only shows between the threshold and threshold + discount. The section
  therefore shows the wrong order on 7800 (wrong 7300, free shipping; right 7799) and
  prints the 6000 case to make the point that typical carts hide the bug.
- Examples: pipe.mts, pricing-pipeline.mts (6000 -> 5999, 9000 -> 8500, plus the
  "one more rule" what-if: save10 then save5 on 12000 -> 10500), partial.mts (the
  `bind(null, ...)` vs arrow what-if, kept in its own file), pipeline-order.mts (the
  mistake, with the `tap` step the plan allowed), and pricing-pipeline.test.mts (the
  "pin it with a test" fix: each step alone, plus the order case 7800 -> 7799).
- `compose` uses `reduceRight`, glossed in a code comment at first use.

## 2026-12-01 — Section 1.2.7 probes and examples

- Debounce and throttle are typed concretely (`(query: string) => void` and
  `(value: number) => void`), since generics wait for Chapter 1.11. Throttle starts
  `lastRunMs` at `-Infinity` (glossed in prose and a comment) so the first call runs.
- Tests use the top-level `mock.timers` from node:test with `reset()` at the end of
  each test (no `t.mock`, no `afterEach`), matching the plan's `enable`/`tick`/`reset`
  gloss. Verified on nodejs.org/api/test.html (2026-12-01): MockTimers added in
  v20.4.0, stable since v23.1.0, `apis` values include `setTimeout` and `Date`.
  Node.js 22 (the default PATH) still prints an ExperimentalWarning for MockTimers;
  every output in the section was captured on Node.js 26.14.0, which prints none.
- Extra file beyond the plan's list: examples/1.2/debounce-what-ifs.mts runs the
  what-ifs (tick 1 ms short of the wait; a 5 ms wait shorter than the 10 ms keystroke
  gap) with `mock.timers` in a plain script, so their output is deterministic instead
  of depending on real-timer margins. The real-time throttle demo (optional) is not
  shown.
- The mistake's diagnosis counts wrappers in debounce-per-call.mts (a counter in the
  handler) instead of logging inside `debounce`, so debounce.mts stays the clean,
  exported version; the fix points back to debounce-demo.mts.
- Test output is captured with `--test-reporter=spec` (the default reporter in a
  terminal; piped output would be TAP) and shown under the command `node --test`.
- Idempotency is cross-referenced as Chapter 7.3 (its title names idempotency) rather
  than "Part 07".

## 2026-12-01 — Section 1.2.8 lab design

- Eligibility of a promotion is decided once, on the subtotal (`isActive` and
  `subtotalMinor >= minSubtotalMinor`), and each eligible promotion becomes the step
  `amountOff(amountOffMinor)(0)`. Building the step with the promotion's minimum would
  re-check it against the already discounted amount, so with two stacked promotions the
  second could skip itself while `applied` still listed it. The policy comment in
  pricing.mts states: minimums on the subtotal, discounts in policy order, then shipping
  on the discounted amount.
- Names refined from the plan: the deps interface is exported as `PricerDeps`; input
  validation is a private `checkAmount(label, value)` used by `subtotalOf` for both
  quantity and unit price (non-negative integers; 0 allowed). The log line is
  `priced N line(s): total T [CODES]` (codes joined with ",").
- pricing.mts is shown in two excerpts (pure part in Step 3, the edge in Step 4) that
  together are the whole file; pipe.mts and both test files are shown in full.
- Production wiring is run (not only shown) with `node --input-type=module -e` and the
  real clock; its output (6499, no promotion) is stable for any run after 2026-11-30,
  which the text says.
- Tests: 2 in pipe.test.mts, 6 in pricing.test.mts; `npm test` 117 -> 125.
  acme-orders/README.md unchanged.

## 2026-12-01 — Section 1.2.11 word budget

- The plan's 80-100-word model answers, ten question texts and ten follow-ups do not
  fit together under the 1,000-word ceiling. The ceiling wins (decisions 2026-11-19):
  every answer is held at 80 words, question texts are shortened without changing what
  they ask, and each follow-up is a short phrase. The section counts exactly 1,000.
  Later chapter plans should budget interview sections at about 1,050 words, or ask
  for 75-90-word answers.

## 2026-12-01 — Section 1.2.14 answer key

- ex-lost-this.mts shows both fixes through one `createCart(fix)` factory, so arrow and
  `bind` run side by side (as the plan notes describe); the starter's broken line is
  not kept beside the fix, unlike Chapter 1.1's solutions, to stay within the files'
  purpose of showing the two fixes.
- ex-debounce-plus.test.mts resets mock timers in `afterEach` instead of at the end of
  each test, so a failed assertion cannot leave fake timers enabled for the next test.
- Test output in the Answer Key uses Chapter 1.1.14's filter (`sed` drops durations,
  `grep` keeps result and pass/fail lines); the section lands at 768 prose words
  (ceiling 770) after trimming quiz answers 3 and 8 and the follow-ups 2 and 7.
- No glossary rows: the section defines no terms. Chapter 1.2 status set to drafted;
  Next is 1.3.1.

## 2026-12-01 — Chapter 1.2 review: author decision (delegated to the orchestrator)

- Item 9, percentages of minor-unit amounts under the fixed-amount rule: keep the
  examples (pricer tax in 1.2.3, quiz Q4 and Q7, the ex-bind-this test). Each place that
  computes a percentage of a cent amount gets a code comment, not prose (to protect the
  word ceilings): "Inputs chosen to divide evenly; rounding money is taught in Chapter
  1.4." Quiz Q5 is a prose question with no run, so it has none. Outputs unchanged.
- Item 6: `### What if we change it?` in 1.2.6 is placed after the base explanation of
  pricing-pipeline.mts, so the save10 rule and partial.mts sit under it. word-count.mjs
  counts heading words, so 1.2.6 was trimmed by six words elsewhere.


## 2026-12-01 — Chapter 1.3 plan (approved automatically)

Plan: course/plans/chapter-1.3.md. Sections (book/01-javascript-typescript/): 1.3.1 Why
this matters, objectives and prerequisites; 1.3.2 Properties in depth: descriptors,
getters and setters; 1.3.3 Prototypes and the prototype chain; 1.3.4 Classes:
constructors, inheritance and static members; 1.3.5 Private state: #private fields and
TypeScript modifiers; 1.3.6 Immutability: Object.freeze, shallow and deep copies; 1.3.7
Proxies, Reflect and traps; 1.3.8 Guided lab: the Order class and a read-only view for
plugins; 1.3.9 Common mistakes and debugging clinic; 1.3.10 Exercises; 1.3.11 Interview
questions; 1.3.12 Self-check quiz; 1.3.13 Summary, cheat sheet and further reading;
1.3.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections). No deviation from
  course/plans/part-01.md. Placement: properties and descriptors first (everything
  later acts on them), then prototypes, classes, private state, immutability and
  copies, and proxies last (they intercept every operation taught before and break on
  `#x` fields).
- Terms owned exactly as in part-01.md section 3 (property descriptor, getter/setter,
  `Object.defineProperty` in 1.3.2; prototype, prototype chain, `Object.create` in
  1.3.3; class, `extends`/`super`, static members in 1.3.4; `#x` and the TS modifiers
  in 1.3.5; immutability, `Object.freeze`, shallow vs deep copy, `structuredClone` in
  1.3.6; Proxy, trap, Reflect in 1.3.7). "method" is also defined in 1.3.2, because
  Section 1.2.1 forward-referenced it to Chapter 1.3. Prototype pollution is taught as
  the security step of 1.3.3. Immutable update and structural sharing stay with
  Section 2.3.4, Immer with Section 2.9.6.
- Lessons of the Chapter 1.1 and 1.2 reviews applied: four starter files in
  examples/1.3/exercises/ for the four fix/extend exercises (1.3.10 ceiling 240); an
  inline-explanation table that also covers plain words ("handler", "plugin",
  "snapshot"); later-owned terms (minor units, rounding, `Symbol`, `typeof null`,
  `any`, generics, `WeakMap`) only glossed with a forward reference; `### What if we
  change it?` required in every core section; writers leave 10-20 words under each
  ceiling because headings count; interview planned at 72-78-word answers with
  questions of at most 12 words and follow-ups of at most 6, about 960-980 words;
  money examples use integer cents and fixed amounts, no percentages.
- TypeScript within part-01.md section 4: classes and `private`/`protected`/`readonly`
  are owned here; type arguments to built-in generics `Record<string, unknown>`,
  `ProxyHandler<object>` and `new Proxy<OrderSnapshot>(...)`; `Object.create`'s `any`
  glossed with Chapter 1.10. Parameter properties appear only in broken/ (TS1294 and
  Node's ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX, both probed).
- Lab: creates acme-orders/src/orders/order.mts (`Order` class with `#status`,
  `#lines`, getters, `addLine`/`place`/`cancel`, static `MAX_LINES`, private
  `#assertDraft`, `snapshot()`, `runPlugin`) and src/lib/read-only-view.mts (deep
  read-only `readOnlyHandler`) with tests; reuses `subtotalOf` from Section 1.2.8; no
  package.json, tsconfig or web/ change. Plugins get a proxy of a plain snapshot, not
  of the instance (private fields fail through a proxy; plugins must not reach
  `place()`). Clarifications: `TypeError` and `Error` are thrown besides `RangeError`
  (one-line glosses; Chapter 1.7 replaces them); a generic `readOnlyView<T>` is noted
  for the Chapter 1.11 planner. Prototype probed 2026-12-01 and deleted: `npm test`
  133 tests (baseline 125), `npm run typecheck` and `npm run typecheck:examples` pass.
- Budget 6,630 prose words: 1.3.1 450, core 3,050 (480, 520, 600, 450, 480, 520), lab
  500, clinic 350, exercises 240, interview 1,000, quiz 140, summary 200, Answer Key
  700 (ceiling 770). Section budgets are ceilings.

## 2026-12-01 — Section 1.3.2 examples

- define-hidden.mts is kept as its own file (plan allowed merging into descriptors.mts) and a fourth example,
  examples/1.3/missing-field.mts, holds the step-7 mistakes (missing JSON field; getter-only write), so the
  what-if and the debugging walkthrough each have real output.
- The getter-only write is reached through a parameter typed `{ totalMinor: number }` (TypeScript lets a
  readonly property flow into a mutable type), so the file type-checks without `as` and the runtime
  TypeError is real. No examples/1.3/broken/ file was needed in 1.3.2; the broken/grep/fold sentence
  falls to Section 1.3.4 as the plan's toolchain rules allow.

## 2026-12-01 — Section 1.3.3 examples

- The pollution merge copies a nested value with `Object.assign(existing, value)` instead of calling itself
  recursively: a recursive call needs the narrowed `object` value as `Record<string, unknown>`, which tsc
  rejects (TS2322, probed) without `as`, `any`, a type guard or `Reflect`, all later chapters' tools. The
  vulnerability is the same (`target["__proto__"]` hands `Object.prototype` to the copy), output
  `isAdmin true`; recursion is still first glossed in Section 1.3.6.
- The fix is a separate file, examples/1.3/pollution-fixed.mts (a polluted `Object.prototype` would leak into
  the fixed run in the same process). A fifth example, prototype-what-if.mts, holds both what-ifs; it uses
  an optional `speed?` property so `delete` type-checks.
- Glossary rows added for prototype pollution and `instanceof` (both allowed by the plan).

## 2026-12-01 — Section 1.3.4 examples

- `Line` in class-basics.mts uses public fields only (`#x` is Section 1.3.5's), so the instance prints
  `Line { sku: 'MUG', quantity: 2, unitPriceMinor: 1500 }` and the prototype holds the `totalMinor` getter
  instead of the plan probe's `quantity` accessor.
- `FreeOver` extends `ShippingRule` directly (not `FlatShipping`), keeping the hierarchy one level deep as
  the section's trade-off recommends; the static `MAX_FEE_MINOR` sits on the base class so its inheritance
  by subclasses is shown. `static flat` stays on `FlatShipping`.
- The three what-ifs share examples/1.3/broken/class-what-if.mts (calling without `new` and reading a static
  through an instance do not type-check: TS2348 and TS2576, both shown). This is the chapter's first
  broken/ use, so it carries the broken/grep/fold sentence; examples/1.3/broken/tsconfig.json is created
  here. The Node `ReferenceError` line is longer than 90 characters, so its command pipes through
  `fold -s -w 90`, shown in the title line.

## 2026-12-02 — Section 1.3.5 examples

- The two parse-time error demos stay in separate files (examples/1.3/broken/hash-outside.mts and
  param-properties.mts): each makes Node reject the whole file, so one merged file would show only
  the first error. The `protected` what-if is folded into broken/ts-private-bypass.mts (TS2445),
  next to TS2341 and TS2540.
- Uncaught Node traces are trimmed by the shown command itself (`2>&1 | grep SyntaxError`, plus
  `fold -s -w 90` for the long ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX line), so the pasted output is
  exactly what the command prints.
- Probed 2026-12-02: TypeScript 6.0.3 still reports TS2540 for a bracket write to a `readonly`
  property, but not for bracket writes to `private` or `protected` ones; the comparison table says so.

## 2026-12-02 — Section 1.3.6 examples

- freeze-shallow.mts calls `Object.freeze(settings)` without using its result, so the binding keeps its
  mutable type and the top-level write compiles; the run-time TypeError is shown in examples/ (which must
  type-check), and tsc's TS2540 for `const x = Object.freeze(...)` is shown in broken/shallow-freeze.mts.
- `deepFreeze(value: unknown)` walks `Object.values(value)` after a `typeof`/`!== null` check (no `as`);
  it does not guard against cycles (the defaults have none).
- copy-compare.mts backs every table row: spread of a class instance (`instanceof` false) and
  `JSON.stringify` of a function-valued property (`{}`) were added to the plan's probes. The method call on a
  cloned instance prints `TypeError: line.describe is not a function` (plan item "not verified yet", now
  verified). No `::: version` callout: the `structuredClone` Node.js history was not verified, so it is not
  stated.

## 2026-12-02 — Section 1.3.7 examples

- The step 7 run (examples/1.3/proxy-private.mts) prints a 92-character engine message, so its command is
  `node examples/1.3/proxy-private.mts | fold -s -w 90` (precedent: 1.3.4 this-before-super), trailing
  spaces removed. Its fix puts the snapshot behind a small read-only `set` trap that throws `TypeError`
  (the lab's full handler stays in 1.3.8).
- Receiver probe re-run without `as keyof`: `Reflect.get(target, key)` without the receiver printed `4`,
  with it `20`. MDN's "Proxy" page section "No private field forwarding" verified on 2026-12-02 and cited
  in the text (plan item "not verified yet", now verified).
- Glosses for `ProxyHandler<object>`, the `new Proxy<Settings>` type argument, `throw`/error classes and
  `TypeError` live as code comments to stay under the 520-word ceiling (508 prose words).
- "Isolation needs a separate process" cites Chapter 4.9 (Child Processes, course/outline.md).
- `::: version` callout: Node.js 26 prints a proxy as `Proxy({ ... })`; no claim about when it changed.

## 2026-12-02 — Section 1.3.8 lab

- Plugin tests live in a separate file, src/orders/run-plugin.test.mts (plan allowed either), so Step 3's
  `node --test src/orders/order.test.mts` output is the same before and after runPlugin is added; the
  optional src/lib/read-only-view.test.mts was written (3 tests). Total 11 new tests: 125 -> 136.
- `readOnlyHandler` adds a `preventExtensions` trap (not in the plan's API): without it, `Object.freeze(view)`
  forwards preventExtensions to the target, making the snapshot non-extensible before the `defineProperty`
  trap throws. `Object.freeze(view)` now throws `read-only view: cannot prevent extensions` (the plan's
  probe expected `cannot define status`); a test checks the target stays extensible.
- Order's Step 2 excerpt omits the `readOnlyHandler` import, which Step 5 tells the reader to add, so each
  step runs in order. `addLine` validates quantity itself (positive integer) and the price through
  `subtotalOf([line])`; `cancel()` has no state guard (idempotent, as planned).
- Verified on the day: `order["status"] = "placed"` on an `Order` throws `TypeError: Cannot set property
  status of #<Order> which has only a getter` (stated in the text, not shown as output).

## 2026-12-02 — Section 1.3.9 clinic

- Item 3 is new material against 1.3.6 (which already showed `line.describe is not a function` after
  `structuredClone`): the clinic uses a JSON round trip of a saved cart annotated `Line[]` (accepted by tsc
  because `JSON.parse` returns `any`) and teaches the fix, a `static fromData(data: LineData)` factory;
  `clone()` is named in prose.
- Item 1's fix in code is the unfrozen snapshot; "return the real value for frozen properties" is named in
  prose only. The example prints the descriptor of `lines` as the diagnosis step.
- A fourth example, examples/1.3/clinic-inspect.mts, backs the debugging method (plan item 4): prototype
  walk printing `constructor.name` and `Object.hasOwn(level, "label")`, an accessor's descriptor,
  `Object.isFrozen` per level, and `types.isProxy` from node:util. `util.types.isProxy(value)` verified on
  https://nodejs.org/api/util.html on 2026-12-02 (Added in v10.0.0; returns true for a Proxy instance);
  no `::: version` callout needed.
- The setter-recursion message `RangeError: Maximum call stack size exceeded` verified on Node.js 26.14.0
  (plan item "not verified yet"). "Call stack" is glossed inline with Chapter 1.6 (its owner); no row.


## 2026-12-02 — Section 1.3.14 answer key

- The two challenge solutions whose tests import the solution module
  (ex-revocable-view.mts, ex-clone-cart.mts) export only; their demos live in
  ex-revocable-view-demo.mts and ex-clone-cart-demo.mts, so `node --test` output shows
  no demo lines. The answer key says why in one sentence.
- Solution code in the answer key is shown as `// excerpt:` blocks cut from the files by
  script (verbatim line ranges); tests are represented by their filtered `node --test`
  output, as planned in course/plans/chapter-1.3.md section 1 (1.3.14).
- `finally` is glossed inline in the revocable-view solution ("runs after its `try`
  block whether that finished or threw") with a forward reference to Chapter 1.7; no
  glossary row.
- Interview note 10 states the startup-freeze advice as a caution without quoting the
  throwaway probe's output.

## 2026-12-02 — Chapter 1.3 review: further-reading lists

- Further-reading link lists in summary sections are exempt from the 25% bullet/table
  line rule (style guide section 4): the links wrap across several lines, so the list
  share of 1.3.13 is 57% (review finding 10, option a; decided by the orchestrator, to
  whom the author delegated decisions). The rule still applies to everything else.
  scripts/check-book.mjs does not measure the ratio, so no script change.

## 2026-12-02 — Chapter 1.4 plan (approved automatically)

Plan: course/plans/chapter-1.4.md. Sections (book/01-javascript-typescript/): 1.4.1 Why
this matters, objectives and prerequisites; 1.4.2 Primitive types, typeof and symbols;
1.4.3 Type coercion and equality; 1.4.4 Numbers: IEEE 754 doubles, safe integers and
BigInt; 1.4.5 Money: minor units, rounding policies and Intl.NumberFormat; 1.4.6
Strings: code units, code points and graphemes; 1.4.7 Dates and time: Temporal, time
zones and Intl.DateTimeFormat; 1.4.8 Guided lab: a shared money module and business
dates; 1.4.9 Common mistakes and debugging clinic; 1.4.10 Exercises; 1.4.11 Interview
questions; 1.4.12 Self-check quiz; 1.4.13 Summary, cheat sheet and further reading;
1.4.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections). The Part plan's five
  topics become six core sections: types and coercion split into primitives/`typeof`/
  symbol (1.4.2) and coercion/equality (1.4.3); numbers and money one each; strings
  and dates one each, as part-01.md section 7 requires. No deviation from
  course/plans/part-01.md.
- Terms owned exactly as in part-01.md section 3, plus "symbol" (1.4.2), which
  part-01.md lets Chapter 1.5 mention as "1.4 (`Symbol` itself)". The JavaScript sense
  of coercion gets its own row, "type coercion"; the 2.8.6 "coercion" row is left for
  the Part 01 review to rename. Allowed extra rows: truthy/falsy, largest-remainder
  allocation, basis point, well-known symbol.
- Lessons of the Chapter 1.1-1.3 reviews applied: four starter files in
  examples/1.4/exercises/ (ex-quantity, ex-float-total, ex-delivery-window,
  ex-allocate-discount); an inline-explanation table that includes jargon (locale,
  ICU, CLDR, IANA, ISO 8601/4217, epoch, UTC, DST, surrogate); later-owned terms
  (iterables, spread over strings, `sort`, `Map`/`Set`, `finally`, `any`, narrowing,
  template literal types, validation) only glossed with a forward reference; writers
  leave 10-20 words under each ceiling; interview at 72-78-word answers (1.3.11 landed
  at 944/1,000 this way); test files never import modules that print demo output.
- Toolchain rules new in this chapter: no example depends on the machine's time zone
  (`TZ=America/New_York node ...` in the command for `Date` examples; Temporal always
  names its zone; no `Temporal.Now` output); emoji, no-break spaces, combining marks
  and lone surrogates are printed as code points through a `codePoints` helper, never
  raw; Temporal values are printed with `toString()` because `console.log` shows
  `Temporal.Instant {}` on Node.js 26.14.0; coercion that tsc rejects is run through
  `unknown`-typed helpers, with the compile errors shown once from broken/.
- Lab: creates acme-orders/src/domain/money.mts (Money, minorDigits, money,
  parseMoney, addMoney, roundHalfEven, BASIS_POINTS_PER_UNIT, percentOf, taxOf,
  allocate, formatMoney) and src/domain/business-date.mts (BusinessCalendar,
  isBusinessDay, nextBusinessDay, shipDate in the tenant's zone with a local cut-off)
  with tests; changes pricing.mts (`percentOffBps`, `percentOff`, policy currency,
  `Quote` with Money) and order.mts (required currency, `subtotal` getter) and their
  tests. No package.json, tsconfig or web/ change: tsconfig `lib` already has
  `esnext.temporal`. Prototype probed 2026-12-02 and deleted: `npm test` 143 tests
  (baseline 136), `npm run typecheck` passes.
- Clarification: `formatMoney` keeps web/'s results for every safe integer without the
  `as Intl.StringNumericLiteral` assertion web/ uses (part-01.md section 4 forbids `as`
  before Chapter 1.10; TypeScript 6.0.3 rejects plain and computed strings for that
  parameter). It formats the whole part as a BigInt and splices in the fraction digits
  with `formatToParts`; Number division was rejected because it is wrong above about
  2^51 minor units (probe).
- Budget 6,650 prose words: 1.4.1 420, core 3,070 (460, 560, 480, 540, 470, 560), lab
  540, clinic 340, exercises 240, interview 1,000, quiz 140, summary 200, Answer Key 700
  (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15, plus
  ICU 78.3, CLDR 48.0, Unicode 17.0 and tz data 2026e (recorded in course/versions.md
  "Runtime facts"). Temporal is on by default in Node.js 26 (release notes), Stage 4
  since March 2026 with expected publication in ECMAScript 2027, and "Limited
  availability" on MDN (checked 2026-12-02).

## 2026-12-02 — Section 1.4.1 wording

- The plan's ticket (b) says the 10% promotion on $10.05 "charged one cent more" than the
  finance spreadsheet. The direction depends on which rounding each side used
  (`10.05 * 0.1` is `1.0050000000000001` on Node.js 26.14.0; half-up of 100.5 cents is
  101, half-even is 100), so the text says the discount was "one cent off" the
  spreadsheet without a direction. 1.4.5 may pick the direction when it shows the run.
- The version box drops the "full ICU by default" sentence (budget); 1.4.5 glosses ICU
  and can cite nodejs.org/api/intl.html there.

## 2026-12-02 — Section 1.4.2 choices

- The broken/ sentence (files fail tsc on purpose; `grep` keeps one file's errors,
  `fold` wraps lines; Section 1.1.3) appears in 1.4.2, the chapter's first tsc command,
  not in 1.4.3 as the plan said; 1.4.3 cross-references Section 1.4.2 instead.
- tsc reports TS2731 for `` `${sym}` `` and TS2469 (not TS2731) for `sym + ""` on
  TypeScript 6.0.3; the what-if shows both lines.
- Dropped for the 460-word ceiling: the `structuredClone` what-if (probe: a symbol key
  is not copied, `Object.getOwnPropertySymbols` of the clone printed `[]`; 1.4.11 or the
  answer key may use it), `Object.prototype.toString.call`, and printing the
  symbol-keyed object with `console.log`.
- Well-known symbols live inside the glossary row "symbol (`Symbol`; well-known
  symbols)"; no separate row.

## 2026-12-02 — Section 1.4.3 choices

- Kept equality.mts separate from coercion.mts (the plan allowed merging); added
  negative-zero.mts for the `-0` what-if (`Math.round(-0.4)`, `1 / -0`, `Object.is`).
- The broken/ sentence is not repeated; the what-if cross-references Section 1.4.2.
- The `==` probe row was trimmed to eight pairs plus `NaN`/`NaN` and `0`/`-0`, so every
  table cell for `==`, `Object.is` and SameValueZero is backed by equality.mts output;
  `===` cells rest on the same run (`nan === nan`, `zero === negZero`) and the spec
  (IsStrictlyEqual). `Map` with a `-0` key was dropped for budget (named in prose only).
- `parseQuantity` checks `Number.isNaN` before `Number.isInteger` so `"12px"` gets its
  own message; the global `isNaN` is glossed in a code comment, not run.
- The discount example (`if (!promo.discountCents)`, integer cents) is the step-7
  mistake; glossary adds the allowed row truthy / falsy. The 2.8.6 "coercion" row is not
  edited.


## 2026-12-02 — Section 1.4.4 choices

- Examples: doubles.mts, bigint.mts (added for the BigInt definition and its errors),
  order-ids.mts, number-what-ifs.mts (kept separate) and float-compare.mts.
- BigInt/number mixing is shown at run time through `JSON.parse("2")`, whose result
  tsc does not check (Chapter 1.10), instead of `any`, which Part 01 reserves for
  Chapter 1.10; the text says tsc rejects `bigint * number`.
- Verified 2026-12-02: the TC39 Decimal proposal is listed under Stage 2 in the
  tc39/proposals README (named in a version note). MDN's BigInt page warns that BigInt
  operations are not constant-time (timing attacks, cryptography) but makes no speed
  claim, so the section states no performance comparison.
- `Number.MAX_VALUE` and `Number.MIN_VALUE` not named (not printed, budget).

## 2026-12-02 — Section 1.4.5 choices

- Examples split into two side-effect-free modules shown in full (money-parse.mts:
  `minorDigits`, `parseMinor`; money-round.mts: `roundHalfEven`, `allocate`) and demo
  files that import them (minor-units.mts, rounding.mts, promo-split.mts,
  float-parse.mts), so the step-7 fix reuses `parseMinor`. The plan's intl-number.mts
  was split: locales, accounting, `formatToParts` and the invalid code stay there; the
  what-ifs (`roundingMode`, `"ABC"`, `supportedValuesOf`, 2^53 - 1) are in
  intl-what-ifs.mts. The float parse (1998) appears only in float-parse.mts (step 7),
  not also in minor-units.mts.
- The rounding-modes table is printed by rounding.mts (aligned with `padEnd`/
  `padStart`) instead of a Markdown table, so every cell comes from the run and costs
  no prose words.
- No ja-JP output (U+FFE5 is not in the chapter's allowed output characters); JPY is
  shown with en-US (`¥`). No-break spaces are printed as `~` through `replaceAll`,
  since `codePoints` belongs to 1.4.6.
- ISO 4217 digits are not stated (source unreachable); the text gives Intl's digits as
  Node.js 26.14.0 reports them (HUF 0) and says to store with the payment provider's
  digits. The 20,000-amount loop over 2^51-2^53 was not rerun, so the text states only
  the shown 2^53 - 1 case.
- Promotion lines 336, 336, 333 cents: per-line half-even sums to 101 while the order's
  discount is 100. Display in examples divides cents by 100 (exact at that size, said in
  a comment); Section 1.4.8 formats exactly.
- `Intl.NumberFormat` V3 (`roundingMode`) verified in tc39/proposals
  ecma402/finished-proposals.md (publication year 2023) on 2026-12-02.
- Basis point gets its own glossary row.

## 2026-12-02 — Section 1.4.6 choices

- code-points.mts holds the `codePoints` and `graphemes` helpers with no demo output
  (side-effect free, as money-parse.mts in 1.4.5); string-units.mts is its demo, so the
  plan's "tiny demo" lives there and importing files print nothing extra.
- Comparison, normalization and byte counts got their own example, string-compare.mts
  (not in the plan's list), so every value the definitions cite comes from a run; the
  what-ifs live in string-what-ifs.mts.
- The label service's limit is stated as 20 graphemes (what the printer shows); the
  label "Gift for Zoe, love" (e with diaeresis) plus a gift emoji puts the emoji at code
  units 19-20, so `slice(0, 20)` leaves a lone surrogate.
- Source files write every non-ASCII character as an escape (U+00E9, U+0301, U+00EB
  included), not only emoji; output shows them through `codePoints` or
  `JSON.stringify`, except `encodeURIComponent`'s percent escapes.
- `sort` is not used: the code-unit vs locale comparison is shown with `<`,
  `localeCompare` and `Intl.Collator.compare` on pairs.


## 2026-12-02 — Section 1.4.7 choices

- The Tokyo ticket ("a day late every afternoon") is modelled as a cut-off of 14:00
  read on the server's UTC clock: afternoon orders after Tokyo's real 14:00 cut-off
  were promised same-day shipping and shipped a day later (plan's "dated yesterday"
  wording did not fit the arithmetic: Tokyo is UTC+9, so a UTC date is behind only
  before 09:00). New York keeps the plan's stored 19:00 UTC cut-off (wrong from DST).
  The ship-date rule is today or tomorrow; business days stay in the lab (1.4.8).
- New York's pre-DST example uses Thursday 2026-03-05 so "tomorrow" is not a Saturday.
- Invalid zone example uses "Mars/Olympus", which Node.js 26.14.0 rejects with
  `RangeError: Temporal error: Not a valid time zone string` (the plan's "Unknown time
  zone identifier" text is not shown).
- Intl what-ifs use `dateStyle`/`timeStyle` "short" in en-GB, de-DE and ja-JP, whose
  output is plain ASCII (ja-JP "short" has no CJK characters); en-GB gives 24-hour
  times. (Probe: en-US `timeStyle: "short"` printed `6:30 AM` with a plain U+0020
  space on Node.js 26.14.0.)
- Temporal `<`/`==` comparison probes were not shown (word budget); `===` vs `equals`
  vs `compare` is shown instead.

## 2026-12-02 — Section 1.4.8 choices

- `money(amountMinor, currency)` is the one checked constructor: it validates the code
  through Intl (keeps the given spelling; no upper-casing) and the safe range; every
  other function returns through it. `allocate` returns `Money[]` (tests compare the
  `amountMinor` values).
- `formatMoney` formats the whole units as a BigInt (`-0` below one unit) and replaces
  the `fraction` part with the remainder formatted as a number below 1, so localized
  digits survive; no `as`. Compared with web/'s decimal-string version: 0 differences.
- `percentOff` rejects rates outside 0-10,000 bps with `RangeError`; a promotion takes
  its fixed amount off first, then its percentage.
- Lab tests: money 5, business-date 3 (split by topic instead of one 8-assertion test),
  pricing +1, order +1: `npm test` 146 (plan prototype 143).
- tsc after the pricing type change reports the promotion's missing `percentOffBps`
  first and the policy's missing `currency` only after that fix (shown in prose, not
  pasted); `deepEqual` expectations are not type-checked, so the two deep-equal tests
  fail at run time until updated (probe: 4 of 6 old pricing tests fail).
- acme-orders/README.md unchanged.

## 2026-12-02 — Section 1.4.9 choices

- Clinic item 3 (DST due date) kept: on Node.js 26.14.0 with `TZ=America/New_York`,
  `new Date(2026, 9, 30)` plus 3 x 24 hours prints `Sun Nov 01 2026 23:00:00 GMT-0500`,
  so the replacement ("offset instead of a zone id") was not needed. Temporal's
  `add({ hours: 72 })` shown as the same mistake.
- The no-break-space failure is shown through node:test output piped through
  `sed 's/\xc2\xa0/~/g'` (the `~` marker of Section 1.4.5) and `grep` (counts and diff
  only; durations dropped), on a continued command line as in Section 1.1.14.
- The CSV fix copies a compact `parseQuantity` that allows 0 (stock can be 0), unlike
  Section 1.4.3's version (quantities from 1).

## 2026-12-02 — Section 1.4.10 choices

- Challenge 1 (delivery window) counts weekdays only, no holiday list, so the starter
  and solution stay short; the text says "three weekdays". The lab's
  `nextBusinessDay` remains the holiday-aware version.
- Guided 2 uses prices 24.95, 24.95 and 0.10: the exact tax is 412.5 cents, so
  `Math.round` gives 4.13 and half-even gives 4.12 (found by a search over sample
  prices; no float error is needed for the one-cent gap). Challenge 2 uses lines 1995,
  1995 and 1250 cents (per-line sum 525, order 524).
- Starters print the bug only; the expected figure in Guided 2 is a comment.
- Solutions were probed in throwaway files and deleted; shapes and real output are in
  course/plans/chapter-1.4.md section 7 for the 1.4.14 writer.

## 2026-12-02 — Section 1.4.12 choices

- Quiz question 1 reads the quantity through `JSON.parse('{"qty":"5"}')` (typed any,
  as Section 1.3.3 explained) instead of an `unknown`-typed helper for `"5" - 1`: tsc
  rejects `-` on an `unknown` operand, and an `as` assertion is owned by Chapter 1.10.
  `[] == false` and `null == 0` still go through the `loose(a: unknown, b: unknown)`
  helper of Section 1.4.3.
- Question order follows the chapter where the code-file numbers allow (q1, q4, q8
  fixed): 2 is symbols and JSON (1.4.2), 3 is `Object.is`/`includes` (1.4.3).

## 2026-12-02 — Section 1.4.13 choices

- The cheat sheet copies `roundHalfEven` from examples/1.4/money-round.mts without its
  input checks, and a shorter `allocate` in number math (exact while total * weight is
  a safe integer; a comment says the Section 1.4.5 version uses BigInt), to keep the
  page short.
- `NaN === NaN` is shown through `const bad = Number("x")` because tsc reports TS2845
  on the literal comparison; the NFC comparison uses a `string`-typed variable because
  tsc reports TS2367 between two different string literals.
- Further reading merges the plan's eight links into seven bullets (MDN `String` and
  `Intl.Segmenter` share one); `Number.isSafeInteger` was not added (the BigInt page was
  chosen).

## 2026-12-02 — Section 1.4.14 answer key

- All six solution modules in examples/1.4/solutions/ export only; demos live in
  `*-demo.mts` files (ex-same-value-zero has none), so `node --test` output shows no
  demo lines. Code and output are inserted by script: `// excerpt:` blocks are verbatim
  line ranges, outputs come from the commands shown, run twice on Node.js 26.14.0.
- Quiz answers 2, 3, 5, 6, 7 and 9 quote a throwaway run (examples/zz-probe/, deleted)
  as "a quick run printed" instead of "probe", to avoid an unexplained word. BHD's
  formatted amount is quoted without its currency code because Intl puts a no-break
  space after `BHD`, which the output-character rules keep out of print.
- The guided-1 solution keeps the plan's known gap (`Number` reads `"1e3"` and
  `"0x10"`); the Answer Key names it in one sentence.

## 2026-12-02 — Chapter 1.4 review resolutions

- Correction to the Section 1.4.4 entry ("listed under Stage 2"): re-checked
  2026-12-02, the TC39 Decimal proposal is at Stage 1. tc39/proposals lists it in
  stage-1-proposals.md (meeting notes up to 2026-07), not in the README's later-stage
  tables, and the proposal's README says "Stage: Stage 1". The 1.4.4 version note now
  says "Stage 1 of 4" and cites github.com/tc39/proposal-decimal.
- Correction to the Section 1.4.14 entry ("a quick run printed"): quiz answers 2, 6, 7
  and 9 now cite saved files that print the same facts (cheat-sheet.mts,
  minor-units.mts, string-units.mts and string-compare.mts, dst-what-ifs.mts), so no
  answer quotes an unsaved run. Answer 6 no longer states ISO 4217 digits as fact.
- All review nits applied (exponent-notation and `%` comments, "(see below)" for UTC
  in 1.4.7, ICU/CLDR/Unicode cross-reference in 1.4.1, "an API that returns JSON").

## 2026-12-02 — Chapter 1.5 plan (approved automatically)

Plan: course/plans/chapter-1.5.md. Sections (book/01-javascript-typescript/): 1.5.1 Why
this matters, objectives and prerequisites; 1.5.2 Arrays in depth: methods, sorting and
change-by-copy; 1.5.3 Map, Set and grouping; 1.5.4 Iterables and the iterator protocol;
1.5.5 Generators and lazy evaluation; 1.5.6 Iterator helpers: lazy pipelines; 1.5.7
Guided lab: an in-memory order index and lazy pagination; 1.5.8 Common mistakes and
debugging clinic; 1.5.9 Exercises; 1.5.10 Interview questions; 1.5.11 Self-check quiz;
1.5.12 Summary, cheat sheet and further reading; 1.5.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections), one per owned topic:
  arrays (the full method family promised by Sections 1.1.3 and 1.2.2, sorting,
  change-by-copy, stability), `Map`/`Set`/Set methods/grouping, the iteration protocol,
  generators and lazy evaluation, iterator helpers. No deviation from
  course/plans/part-01.md.
- Terms owned exactly as in part-01.md section 3. Allowed extra rows: comparator,
  set-like object. Every "Chapter 1.5" promise found in book/ (grep 2026-12-02: 1.1.1,
  1.1.3, 1.1.8, 1.2.2, 1.2.5, 1.2.9, 1.3.6, 1.3.11, 1.4.2, 1.4.3, 1.4.6, 1.4.8, 1.4.13,
  1.4.14, 2.2.1, 2.3.4) is picked up by a named section; the `Intl.Segmenter` glossary
  row's "(Chapter 1.5)" becomes "(Section 1.5.4)".
- Lessons of the Chapter 1.1-1.4 reviews applied: four starter files in
  examples/1.5/exercises/ (ex-largest-orders, ex-sku-counts, ex-lazy-export,
  ex-round-robin); an inline-explanation table including jargon (dictionary, hash
  table, linear scan, set-like, one-shot, pull-based); later-owned terms (promises and
  async generators 1.6, `finally` 1.7, `WeakMap`/GC/benchmarks 1.9, tuples 1.10,
  generics 1.11, `lib` 1.12, API pagination 7.2) only named with a forward reference;
  writers leave 10-20 words under each ceiling; interview answers 72-78 words; test
  files never import demo modules; quiz and Answer Key cite saved files only; edition
  and stage facts verified on tc39/proposals and tc39.es on the day.
- Toolchain rules new in this chapter: no timing output (counts and the spec's
  "sublinear" wording instead; benchmarks are Chapter 1.9's); arrays of more than six
  numbers printed with `join` (Node.js prints them in columns); iterators printed by
  spreading a finite copy; infinite generators always limited before consuming.
- Clarification: examples/tsconfig.json extends acme-orders/tsconfig.json, and Sections
  1.5.3 and 1.5.6 need lib es2025 before the lab. The 1.5.3 writer adds a temporary
  `lib` override to examples/tsconfig.json; the lab (1.5.7) changes acme-orders as the
  Part plan says and removes the override. Probed 2026-12-02: both configurations pass
  typecheck:examples; earlier chapters' broken/ output is identical under es2025.
- Lab: creates acme-orders/src/orders/order-index.mts (`OrderIndex`: `Map` by id,
  `Map` of `Set`s by status, `refresh`, generator `[Symbol.iterator]` and `withStatus`,
  `countByStatus`, `byTenant` with `Map.groupBy`, `reconcile` with `Set.difference`)
  and src/lib/paginate.mts (`paginate`: eager validation plus an inner generator;
  `pageAt` with `Iterator.from`, `drop`, `take`, `toArray`) with tests; changes
  acme-orders/tsconfig.json `lib` to es2025. Prototype probed 2026-12-02 and deleted:
  `npm test` 151 (baseline 146), `npm run typecheck` passes.
- Budget 6,250 prose words (Part plan 6,300): 1.5.1 400, core 2,700 (580, 580, 520,
  540, 480), lab 540, clinic 330, exercises 240, interview 1,000, quiz 140, summary 200,
  Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15.
  Editions from tc39/proposals finished-proposals.md (2026-12-02): iterator helpers and
  Set methods 2025, grouping 2024, change-by-copy and findLast 2023, flat/flatMap 2019,
  stable sort ES2019 (spec introduction). `Iterator.concat` and Upsert (2026) exist in
  Node.js 26.14.0 but are not used (TypeScript 6.0.3 types Upsert only in
  esnext.collection and does not type `concat`); iterator chunking (2027) is absent.
  One line added to course/versions.md "Runtime facts".

## 2026-12-02 — Section 1.5.2 choices

- Two example files beyond the plan's list: sorting.mts (mutation through an alias,
  default order, text order, change-by-copy on `[3, 1, 2]`, stability) and
  array-what-ifs.mts (`with` negative and past-the-end, index assignment holes, `reduce`
  and `every`/`some` on `[]`), so every value the definitions and what-ifs cite comes
  from a saved run.
- Text-order example uses ASCII words (`apple`, `Zebra`, `banana`) instead of the plan's
  `éclair`, keeping output plain ASCII; `Zebra` before `apple` shows the code-unit order.
- A second broken/ file, broken/readonly-sort.mts, captures the TS2339 text for `sort`
  on a `readonly` array (plan item "writer probes"); both broken/ files are shown by one
  command, `grep sort`, which matches exactly the two file stems.
- `some` short-circuiting is shown by a call counter (2 calls for 5 lines), not stated.
- The step-7 bug uses `toSorted()` without a comparator so the mistake is only the
  string order; the mutation half stays Section 1.2.5's.
- `push`, `pop`, `shift`, `unshift`, `fill` are listed as mutating without their own
  examples (580-word ceiling); `splice` is explained through its row in the table.

## 2026-12-02 — Section 1.5.3 choices

- examples/tsconfig.json gains `"compilerOptions": { "lib": ["es2025",
  "esnext.temporal"] }` and a `"//"` key saying it is temporary until Section 1.5.7
  moves `lib` to acme-orders/tsconfig.json (chapter plan section 3, clarification 1).
  Verified: `npm run typecheck:examples` passes, and `npx tsc -p` of every
  examples/*/broken directory printed byte-identical output before and after (only
  examples/1.5/broken gained the new set-array.mts lines).
- A fourth example file, map-set-what-ifs.mts, holds the what-ifs (re-set order,
  delete-then-add, array and Map arguments to `difference`, `assert.deepEqual` on Maps,
  Sets, `Object.entries` of a grouped object, and the failing grouped-object compare),
  so every claim in the testing paragraph comes from a saved run.
- broken/set-array.mts is used: tsc reports TS2345 `ReadonlySetLike<unknown>`; the
  `grep set-array` capture shows the first two lines (tsc's indented third line, naming
  the missing `has` and `size`, has no file name and is not matched).
- `Object.groupBy` is shown on order totals (large/small) so its printed result stays
  short; `Map.groupBy` groups the order rows by status. The plan's catalog probe sets
  are used with tenant names (A `{MUG, PEN, CAP}`, B `{PEN, HAT}`) and a master catalog
  for the subset/superset checks.
- The `Record<string, number>` row and `ReadonlyMap` are not used (ceiling);
  `ReadonlySet` is glossed in a code comment. The `constructor` dictionary bug is left
  to Section 1.5.9 as planned.

## 2026-12-02 — Section 1.5.5 choices

- csv-rows.mts prints the eager count next to the lazy one (`eager read: 200000 lines
  built: 100000`), so the "far fewer than 200,000" claim rests on a real run.
- The lazy-validation fix uses two named functions (`pagesChecked` checks, `pageStarts`
  is the generator) instead of an immediately called generator expression, which
  would need an extra syntax gloss.
- The `Generator<T, TReturn, TNext>` reading is taught on concrete instances
  (`Generator<string, void, undefined>`, `Generator<number, string, undefined>`,
  `Generator<number, void, number>`); the inline table's gist is kept.

## 2026-12-02 — Section 1.5.7 choices

- Step order differs from the plan's list (which the plan lets the writer choose): both
  modules and both test files come first, each test file run with `node --test`, and
  only then does `npx tsc` fail. This shows TS2693 and the TS2339 helper errors in one
  capture (the tests use helpers on generators) and makes the point that type stripping
  runs code tsc rejects. The capture filters TS7006 with `grep -v` (glossed).
- Probed fact: under lib es2024, `difference` on a `ReadonlySet<string>` gives TS2339
  without the "change your target library" hint; on a `Set<string>` it gives TS2550
  with the hint. The text says only the `Set` line hints at the fix.
- `countByStatus` omits statuses whose Set is empty (after `refresh` moves the last id
  out), so a count of 0 never appears as an entry.
- `paginate`'s generator is a module-level, unexported `pagesOf` (as Section 1.5.5's
  fix used a separate `pageStarts`), not a nested function.
- Ten new tests (5 + 5), not the prototype's 5: `npm test` 156. acme-orders/README.md
  unchanged.


## 2026-12-02 — Section 1.5.9 choices

- Guided 1's starter compares totals as text through a comparator
  (`String(b.totalMinor).localeCompare(String(a.totalMinor))`) instead of calling
  `sort()` with no comparator: a no-comparator sort of order objects compares
  `"[object Object]"` strings and leaves them in place, so it cannot show the plan's
  "$1,000.00 ranks below $250.00" symptom. The comments tie it to the default sort's
  string comparison (Section 1.5.2).
- Starter outputs and solution shapes are in course/plans/chapter-1.5.md, "Exercise
  solution notes (1.5.9)"; the probe solutions were deleted and are recreated by the
  1.5.13 writer.


## 2026-12-02 — Section 1.5.13 answer key

- Solutions recreated from the 1.5.9 notes. The four that start from starters (largest
  orders, SKU counts, lazy export, fair queue) keep their demos in `-demo.mts` files;
  date range and tag changes have tests only. Excerpts and outputs
  are inserted by script from the files and real runs.
- Interview follow-ups state probed behavior without quoting probe output (no saved
  file holds it); quoted output comes only from saved files. Follow-up 4 (WeakMap) was
  probed on Node.js 26.14.0 (object and non-registered symbol keys work, a string or
  registered-symbol key throws `TypeError: Invalid value used as weak map key`, `size`
  is `undefined`, `for...of` throws "not iterable") and checked against MDN "WeakMap";
  garbage collection is glossed inline with a forward reference to Chapter 1.9. No
  WeakMap glossary row (Chapter 1.9 owns it).

## 2026-12-02 — Chapter 1.5 review resolutions

Decided by the orchestrator for the author (reviews/chapter-1.5.md, "Resolved").

- A: the interview answers and follow-ups slightly outside plan 1.5.10's lengths (q1 68,
  q5 80, q9 82, q10 79 words; follow-ups 3, 5, 10 at 7 words) are accepted as is; the
  plan's range is a budgeting device and the section is within its ceiling (955/1,000).
- B: `pop`, `shift`, `unshift` and `fill` get a short gloss at 1.5.2 ("add or remove at
  either end", "overwrite slots"); 1.5.2 is 578/580.
- C: scripts/check-book.mjs now flags a prose line that starts with `1. ` or `1) ` (up
  to three leading spaces) while it continues a paragraph (previous line non-blank
  prose, not a list item, heading, callout marker, table row or block quote):
  CommonMark lets an ordered list interrupt a paragraph only when it starts at 1. Rule
  added to course/style-guide.md section 4. Over all 213 book files it flagged only
  1.5.8:145 before the fix and nothing after.

## 2026-12-02 — Chapter 1.6 plan (approved automatically)

Plan: course/plans/chapter-1.6.md. Sections (book/01-javascript-typescript/): 1.6.1 Why
this matters, objectives and prerequisites; 1.6.2 The call stack, the event loop and
the task queues; 1.6.3 Promises: states, then and chaining; 1.6.4 async/await and
unhandled rejections; 1.6.5 Combining promises: all, allSettled, race and any; 1.6.6
Async iteration: async generators and for await; 1.6.7 Race conditions and
concurrency limits; 1.6.8 Guided lab: batch order import with bounded concurrency;
1.6.9 Common mistakes and debugging clinic; 1.6.10 Exercises; 1.6.11 Interview
questions; 1.6.12 Self-check quiz; 1.6.13 Summary, cheat sheet and further reading;
1.6.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections), one per owned topic.
  No deviation from course/plans/part-01.md.
- Terms owned exactly as in part-01.md section 3 (1.6 owns the general "race
  condition"; 2.4.3 keeps the effect case). Every "Chapter 1.6" promise found in book/
  (grep 2026-12-02: 1.2.2, 1.2.7, 1.3.9, 1.5.5, 2.4.1, 2.6.1, 2.6.5, 2.7.1, 2.8.1) is
  picked up by a named section; the glossary row "callback" gets "Section 1.6.2".
- Lessons of the Chapter 1.1-1.5 reviews applied: four starter files in
  examples/1.6/exercises/ (ex-send-all, ex-promisify, ex-reserve-stock,
  ex-latest-search); an inline-explanation table including jargon; later-owned terms
  (`finally`, error classes, `AggregateError`, cancellation, `using` 1.7; top-level
  await 1.8; memory 1.9; `never`/narrowing 1.10; generics 1.11; Node.js loop phases
  4.1) only named with a forward reference; no `as`; writers leave 10-20 words under
  each ceiling; interview answers 72-78 words; test files never import demo modules;
  quiz and Answer Key cite saved files only.
- Toolchain rules new in this chapter: every printed ordering comes from a real run
  on Node.js 26.14.0, run at least five times; duration-dependent orderings use
  node:test `mock.timers` or `Promise.withResolvers` gates, real-timer demos print
  order only with delays at least 20 ms apart; no `setImmediate`/`nextTick` ordering;
  unhandled rejections shown through `grep -E '^(Error|Node\.js)'` and the exit code
  (no stack paths); entry points use `main();` (no top-level await before 1.8);
  rejection callbacks annotated `(reason: unknown)`; simulated latency uses the
  global `setTimeout` because mock timers do not replace a destructured import
  (nodejs.org/api/test.html; probed).
- Lab: creates acme-orders/src/orders/supplier-feed.mts (paged fake supplier with
  mockable latency and a request counter), src/lib/concurrency.mts (`mapWithLimit`:
  `for await` source, at most `limit` in flight via `Promise.race`, results by index,
  fail fast after in-flight tasks finish, async validation rejects) and
  src/orders/import-orders.mts (`supplierOrders` async generator, `toOrder`,
  `importOrders` taking the order number before the first `await`) with tests.
  Prototype probed 2026-12-02 and deleted: `npm test` 161 (baseline 156), typecheck
  passes. The prototype's first `mapWithLimit` left a rejected task without a handler
  (Node.js reported it unhandled, then PromiseRejectionHandledWarning); the fix
  (both `then` callbacks at creation) is the lab's design and clinic item 1.
- Budget 6,650 prose words (Part plan 6,600): 1.6.1 400, core 3,100 (520, 560, 500,
  540, 460, 520), lab 540, clinic 330, exercises 240, interview 1,000, quiz 140,
  summary 200, Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15.
  Editions from tc39/proposals finished-proposals.md (2026-12-02): async functions
  2017, async iteration and `finally` 2018, `allSettled` 2020, `any` 2021, top-level
  await 2022, `withResolvers` 2024, `Promise.try` 2025, `Array.fromAsync` 2026
  (runs on Node.js 26.14.0, typed only in lib esnext, not used). Async iterator
  helpers are Stage 2. One line added to course/versions.md "Runtime facts".

## 2026-12-02 — Section 1.6.2 event loop

- Glossary: the Part plan's combined row "call stack; event loop; task (macrotask)
  queue; microtask queue" is split into four rows (call stack; event loop; task
  (macrotask); task queue; microtask; microtask queue), plus the two optional rows the
  chapter plan allows (run-to-completion; blocking the event loop). The "callback" row
  (1.2.2) now cites Section 1.6.2 instead of Chapter 1.6 (reference fix only).
- The optional "what goes where" table is left out to stay under the 520-word ceiling;
  Figure 1.6.1 and the prose carry the same mapping. The Part 01 review may add it if
  budget allows.

## 2026-12-02 — Section 1.6.3 promises

- Glossary: the Part plan's row "promise (pending, fulfilled, rejected; settled);
  thenable" is split into two rows, "promise (pending, fulfilled, rejected; settled)"
  and "thenable".
- lost-rejection.mts runs the fixed chain first, then the broken one, so the fixed
  line prints before the unhandled rejection ends the process (one file instead of a
  broken/fixed pair). The two-command capture's `grep` pattern adds `import` to show
  the scripts' own lines.
- The testing paragraph uses a fifth example, examples/1.6/no-return.test.mts (not
  in the plan's list): an un-returned promise lets a wrong expectation pass (both
  tests `✔`; node:test notes activity "after the test ended" and the file exits 1).
  It is a deliberate bug demo; no script runs example tests, so its exit code 1 breaks
  nothing. The output is filtered with `grep -oE` to keep lines within 90 characters.
- The thenable what-if types its callback's return as `unknown`: a non-generic
  `then` method does not match `PromiseLike<T>` (tsc TS2345 in a probe), and typing it
  properly needs generics (Chapter 1.11).
- The executor-throw and `Promise.resolve(promise)` probes: the first is shown in
  promise-basics.mts; the second is left out for budget.

## 2026-12-02 — Section 1.6.6 async iteration

- Glossary: the Part plan's row "async iterable; async generator; `for await...of`" is
  split into three rows: "async generator (`async function*`)", "async iterable; async
  iterator; `Symbol.asyncIterator`" (backpressure glossed in it, no own row) and
  "`for await...of`".
- The realistic example (feed-rows.mts) shows both the lazy consumer and the
  collect-everything consumer, so the plan's "eager version" comparison is in the same
  file; eager-pages.mts carries the step-7 mistake (eager requests inside the
  generator) with its fix in the same file.
- The plain `for...of` what-if moved to Common mistakes as a second slip: tsc TS2488
  from examples/1.6/broken/ plus the runtime `TypeError` line (filtered with
  `grep -E '^TypeError'` to avoid absolute paths).

## 2026-12-02 — Section 1.6.7 race conditions and concurrency limits

- Glossary: the Part plan's row "concurrency limit (bounded parallelism); race
  condition (async, out-of-order completion)" is split into two rows, "race condition"
  (general, naming Section 2.4.3's row as the React case) and "concurrency limit
  (bounded parallelism)". Lost update, read-modify-write, check-then-act, critical
  section, in flight and worker pool are glossed in those rows, without own rows. The
  2.4.3 row is unchanged.
- The worker-pool helper lives in its own output-free module, examples/1.6/map-limited.mts
  (strings in and out, no generics), imported by limited-lookups.mts and
  race-what-ifs.mts, so the what-ifs reuse it without running another demo. Workers
  share one `items.entries()` iterator (Section 1.5.4's one-shot iterators) instead of
  a shared index, which also avoids `T | undefined` reads under
  noUncheckedIndexedAccess. A rejected worker is handled by `Promise.all` over the
  workers (probe: every call rejecting, or limit 0, printed only the caught errors, exit
  code 0, no unhandled-rejection report).
- limited-lookups.mts uses real timers with latencies chosen so every completion time
  differs by at least 20 ms (simulated before writing: finish order P3 P1 P5 P2 P6 P7
  P4 P8 P10 P9); it prints order and counts only. The what-ifs use microtask-only work
  and `Promise.withResolvers` gates (deterministic by specification).
- No test file (budget, as in 1.6.6); testing is named in prose.

## 2026-12-02 — Section 1.6.8 guided lab: batch order import

- API refinements against the plan's prototype shape (the plan allows them): the
  `mapWithLimit` worker takes `(item)` only, not `(item, index)`, because no caller
  uses the index (results are stored by position inside the helper); the worker is
  called through `Promise.try(worker, item)` (Section 1.6.5) so a worker that throws
  synchronously still becomes a handled rejection. supplier-feed.mts adds a small
  exported `FeedOptions` interface for `{ pageSize, latencyMs }`.
- Failure policy as planned: the `if (failed) break` check sits at the top of the
  `for await` body, so the item pulled when the failure is noticed is dropped unstarted
  (shown by the tests: `pulled` 3 with limit 1; `requests` 2 in the import test).
- Tests split by module, 8 in all (156 -> 164): supplier-feed 2 (pages/cursors/requests;
  latency under `mock.timers` with a `settlesSoon` helper that drains 20 microtask
  rounds after `tick(99)` and again after `tick(1)`, so the `false` and `true` checks
  are symmetric; verified by changing the latency to 50, which failed the test),
  concurrency 3 (bad limit rejects and pulls nothing; peak 2 and input order with two
  `Promise.withResolvers` gate maps; first failure rejects and stops pulling),
  import-orders 3 (lazy pages; ids in feed order with placed status and parsed
  subtotal; failed save). The import tests use `latencyMs: 0` with real timers (order
  and counts only, no waiting) because pages are pulled at points a test cannot
  `tick` to without polling.
- acme-orders/README.md unchanged.

## 2026-12-02 — Section 1.6.9 debugging clinic

- Clinic item 1 shows the first, broken version of the lab's `mapWithLimit` (a copy
  for string items in examples/1.6/clinic-late-handler.mts, its `then` with a success
  callback only), not the plan's smaller two-promise copy, because Section 1.6.8
  Step 4 promises that version here. Examples do not import acme-orders code.
- `PromiseRejectionHandledWarning` is shown by running the same script with
  `--unhandled-rejections=warn` (warn-only mode), filtered with `grep -oE` so no PID,
  path or over-long line is pasted; the default run is shown with the grep capture
  and exit code (toolchain rules of the chapter plan).
- Item 2's test file holds both the broken and the fixed `rateOf`, so one
  `--test-timeout=200` run shows the broken test cancelled and the fix passing.
- Item 3 (microtask starvation) uses an async retry loop polling a flag that a
  zero-delay timer sets, since Section 1.6.2 already showed a self-requeuing
  `queueMicrotask`.

## 2026-12-02 — Section 1.6.10 choices

- Challenge 1 (reserve stock) uses a class `Inventory` with an injected audit writer,
  so the starter can show the out-of-order audit with real timers (order only) while
  the solution's tests use a microtask-only audit and need no timers. The fix is "a
  promise chain per SKU"; the text does not call it a lock (Chapter 1.7's lab owns
  the per-key lock).
- Guided 1's solution tests end each fake send in a zero-delay timer: the ordering is
  fixed by the queues (every microtask before the next task), so the test catches the
  `forEach` version without mock timers (a microtask-only fake did not catch it).
- Independent 1's tests cannot detect a missing `clearTimeout`; the demo (the script
  ends at once despite a 60,000 ms limit) carries that point in 1.6.14.
- Starter outputs and solution shapes are in course/plans/chapter-1.6.md, "Exercise
  solution notes (1.6.10)"; the probe solutions were deleted and are recreated by the
  1.6.14 writer.

## 2026-12-02 — Section 1.6.12 choices

- No saved file showed that `Promise.all`'s other operations keep running after it
  rejects (Section 1.6.5 states it in prose), so quiz question 3 is backed by a new
  file, examples/1.6/quiz/all-keeps-running.mts (real timers 20 ms and 60 ms apart,
  event order only), not shown in Section 1.6.12; the 1.6.14 writer quotes it.
- Question 9's counterfactual (numbers taken after the `await` would follow save
  completion order) has no saved run; the answer notes tell the 1.6.14 writer to state
  it as reasoning or leave it out.

## 2026-12-02 — Section 1.6.13 choices

- The cheat sheet copies `mapWithLimit` from acme-orders/src/lib/concurrency.mts with
  `string` items and results and a source typed `AsyncIterable<string> |
  Iterable<string>` (no generics before Chapter 1.11), so it runs on `Map.keys()`.
- Its timing rules use real timers whose gaps are at least 5 ms (race 5 vs 30 ms,
  import latencies 30/10/5/1 ms with limit 2); six runs gave identical output.
- Further reading cites the Node.js learn pages at their post-redirect URLs
  (nodejs.org/learn/..., without /en/).

## 2026-12-02 — Section 1.6.14 answer key

- The withTimeout solution's first test detects a missing `clearTimeout`: it spies on
  the (mocked) global with node:test `mock.method(globalThis, "clearTimeout")`, reads
  `callCount()`, calls `mock.restoreAll()` and `mock.timers.reset()`, then asserts one
  call, so a failure does not leave mocks behind for the next test. "Spy" is glossed
  inline with a forward reference to Chapter 10.2; no glossary row.
- Quiz answer 9's claim (numbers taken after the `await` follow completion order) is
  backed by a saved run: examples/1.6/quiz/number-after-await.mts, real timers 40 ms
  and 10 ms (30 ms apart), printing event order only.
- Interview note 3 states that lock-in rests on the ECMAScript specification alone and
  cites promise-basics.mts only for "resolving again has no effect"; note 7 cites
  quiz/all-keeps-running.mts, which now backs the `Promise.all` case.
- examples/1.6/quiz/all-keeps-running.mts: its comment named quiz question 2; corrected
  to question 3 (output unchanged).

## 2026-12-02 — Chapter 1.6 review resolutions

Decided by the orchestrator for the author (reviews/chapter-1.6.md, "Resolved").

- A: examples/1.6/cheat-sheet.mts follows the plan's timing rule (order only, real-timer
  orderings at least 20 ms apart), replacing the 1.6.13 entry's "at least 5 ms":
  `blocking()` uses the order-only form of blocking-loop.mts (prints `blocked: busy
  loop done true -> zero-delay timer`, no `Date.now()`); `loopOrder` waits 20 ms; the
  `for...of` in `forEachDoesNotAwait` waits 30 ms per item (the forEach timers wait
  1 ms); `boundedImport` latencies are 80/20/40/60 ms with limit 2 (finish order
  `A-2 A-3 A-1 A-4`, 20 ms or more apart). The race (5 vs 30 ms) already met the rule.
  examples/1.6/clinic-late-handler.mts pages wait 40 ms (failure at about 45 ms, next
  page at 80 ms); its output is unchanged. Both re-run five times, identical; 1.6.13's
  output re-pasted.
- B: GUIDE.md section 3 gains "Shell notation used in the book" (`$ `, pipes, `grep
  -E`/`-o`, `sed -E`, `fold -s -w 90`, `2>&1`, `> /dev/null`, `$?`, `\`). Inline
  glosses at the first uses in Part 01: `2>&1` at Section 1.1.8 Step 5 (499/500) and
  `> /dev/null` at Section 1.6.3's clinic (559/560, "(0 means success)" shortened to
  "(0: success)").
- Finding 6 nits were all applied (meaning-preserving).

## 2026-12-02 — Chapter 1.7 plan (approved automatically)

Plan: course/plans/chapter-1.7.md. Sections (book/01-javascript-typescript/): 1.7.1 Why
this matters, objectives and prerequisites; 1.7.2 Errors: throw, Error objects and
error classes; 1.7.3 try, catch and finally; 1.7.4 Expected failures as values: the
Result type; 1.7.5 Cancellation: AbortController, AbortSignal and EventTarget; 1.7.6
Retry with exponential backoff; 1.7.7 Explicit resource management: using and await
using; 1.7.8 Guided lab: a cancellable, retrying supplier import with a lock; 1.7.9
Common mistakes and debugging clinic; 1.7.10 Exercises; 1.7.11 Interview questions;
1.7.12 Self-check quiz; 1.7.13 Summary, cheat sheet and further reading; 1.7.14 Answer
Key.

- Default anatomy mapping with six core sections (14 sections), one per owned topic.
  No deviation from course/plans/part-01.md.
- Terms owned exactly as in part-01.md section 3. Every "Chapter 1.7" promise found in
  book/ (grep 2026-12-02: 1.1.3, 1.1.7, 1.1.8, 1.2.2, 1.2.8, 1.2.9, 1.3.2, 1.3.4,
  1.3.5, 1.3.7, 1.3.8, 1.3.14, 1.4.3, 1.4.8, 1.5.5, 1.5.10, 1.5.12, 1.6.2-1.6.5, 1.6.7,
  1.6.8, 1.6.13, 1.6.14, 2.4.1-2.4.3, 2.6.1, 2.6.3, 2.7.1, 2.8.1, 2.8.3) is picked up
  by a named section. Glossary reference fixes assigned to writers: `extends`/`super`
  and `Promise.all` (1.7.2), `async`/`await` (1.7.3), `Promise.all` cancellation
  (1.7.5), "race condition" lock (1.7.8).
- Section 1.3.8 promised "Plain Error and RangeError become coded error classes in
  Chapter 1.7" (order.mts header comment and closing paragraph). The Part plan does not
  list order.mts for 1.7, so the promise is met at the boundary: the lab's `toOrder`
  wraps those errors in a coded `ValidationError` with `cause`; order.mts keeps
  built-in errors. For the Part 01 review: reword the order.mts comment and the 1.3.8
  paragraph to "are wrapped in coded error classes at the import boundary (Section
  1.7.8)".
- Note for the Chapter 1.11 plan: the lab's src/lib/retry.mts is typed on `FeedPage`
  (no generics before 1.11), like concurrency.mts; part-01.md row 1.11 lists paginate,
  concurrency, lru-cache and errors, and retry.mts should join that list.
- Lessons of the Chapter 1.1-1.6 reviews applied: four starter files in
  examples/1.7/exercises/ (ex-swallowed-error, ex-abortable-quote, ex-retry-bugs,
  ex-connection-leak); an inline-explanation table including jargon; later-owned terms
  (top-level `await using` 1.8; memory 1.9; narrowing 1.10; generics 1.11; type
  guards, assertion functions, validation, `lib` 1.12) only named with a forward
  reference; no `as`; catch values checked with `instanceof`/`typeof`, tests narrow
  with `if (!(error instanceof X)) return false;`; writers leave 10-20 words under
  each ceiling; interview answers 72-78 words; prose lines at most 90 characters; test
  files never import demo modules; quiz and Answer Key cite saved files only; shell
  notation per GUIDE.md section 3.
- Toolchain findings (probes 2026-12-02): node:test `mock.timers` do not advance
  `AbortSignal.timeout` (`aborted after tick(100): false`), so tests build timeouts
  from an `AbortController` and the global `setTimeout`; an unread `using` binding is
  TS6133 under `noUnusedLocals`, a `_` prefix is exempt (`_lease`); `return` without
  `await` inside an `await using` block releases the lease before the work ends
  (clinic item 1); `JSON.stringify` of an error drops `message`, `stack` and `cause`;
  tsx 4.23.15 runs `await using` in acme-orders tests.
- `lib`: @types/node 26.6.6 already references esnext.disposable, so `using` types
  check today; `Error.isError` needs esnext.error (TS2550). As in Chapter 1.5, the
  1.7.2 writer adds a temporary `lib` override to examples/tsconfig.json and the lab
  sets `["es2025", "esnext.temporal", "esnext.disposable", "esnext.error"]` in
  acme-orders/tsconfig.json and removes the override. Probed: both typecheck commands
  and typecheck:examples pass; every examples/1.*/broken/ tsc output is unchanged.
- Lab: creates acme-orders/src/lib/errors.mts (`AppError` with codes, `retryable`,
  `cause`; `ValidationError`; `isRetryable`; `errorMessage` with `Error.isError`),
  src/lib/retry.mts (`backoffDelay`, abortable `sleep`, `retry` with capped jittered
  backoff, `AggregateError` on exhaustion) and src/lib/lock.mts (`KeyedLock`, a promise
  chain per key, `AsyncDisposable` lease, abortable waiting) with tests; changes
  import-orders.mts (page retries, `ValidationError` wrapping in `toOrder`, own
  `AbortController` combined with the caller's signal via `AbortSignal.any`, first
  failure aborts in-flight saves, `ImportError` with `saved` and `cause`,
  `importFromSupplier` holding the lock with `await using`) and its test (the 1.6
  failed-save test now expects `ImportError` and 1 page request instead of 2);
  mapWithLimit, supplier-feed.mts and order.mts unchanged. Prototype probed 2026-12-02
  and deleted: `npm test` 177 (baseline 164), typecheck passes.
- Budget 6,650 prose words (Part plan 6,600): 1.7.1 400, core 3,100 (540, 520, 440,
  560, 480, 560), lab 540, clinic 330, exercises 240, interview 1,000, quiz 140,
  summary 200, Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15.
  Editions (tc39/proposals finished-proposals.md and the tc39.es/ecma262 introduction,
  2026-12-02): try/catch ES3 (1999), `Promise.prototype.finally` 2018, optional catch
  binding 2019, `AggregateError` 2021, Error `cause` 2022, `Error.isError` 2026;
  explicit resource management is Stage 4 with expected publication year 2027 (in the
  current draft, not yet in a published edition); on in Node.js since 24.0.0; not
  Baseline in browsers (MDN); TypeScript 5.2+. One line added to course/versions.md
  "Runtime facts".

## 2026-12-02 — Section 1.7.1 version box and wording

- The version box omits optional catch binding (2019; verified in finished-proposals.md)
  to stay within the 400-word ceiling; 1.7.3 states it where `catch { ... }` is taught.
- MDN's compat data (2026-12-02) lists `using`/explicit resource management from Chrome
  134 and Firefox 141, and `Error.isError` from Chrome 134 and Firefox 138, with no
  Safari support for either (the plan's "Firefox 134" came from v8.dev's May 2025
  page). The box says only "not Baseline (Safari lacks them)".
- Scenario (b)'s "on-call log" is written "the night's error log" to avoid glossing
  "on-call"; "bug" and "operational failure", and "transient failure", are glossed in
  plain words as planned.

## 2026-12-02 — Section 1.7.2 choices

- Shared error classes: examples/1.7/app-error.mts exports `ErrorCode`
  (`"INVALID_INPUT" | "SUPPLIER_DOWN" | "IMPORT_FAILED"`), `AppError` (`name` field,
  `readonly code`, `readonly retryable`, constructor `(message, code, retryable,
  options?)`) and `ValidationError` (code `INVALID_INPUT`, not retryable) and prints
  nothing; later 1.7 examples import it instead of copying. examples/1.7/supplier-line.mts
  (`parseUnitPrice`, `parseSupplierLine`, prints nothing) was split out so that
  error-classes.test.mts can import it without demo output (decision 2026-12-02, 1.3.14).
  Example files: uncaught.mts, error-basics.mts, app-error.mts, supplier-line.mts,
  error-classes.mts, error-what-ifs.mts, lost-cause.mts, error-classes.test.mts.
- examples/tsconfig.json gains the temporary override `"lib": ["es2025",
  "esnext.temporal", "esnext.disposable", "esnext.error"]` with a `"//"` key naming
  Section 1.7.8 as the place that moves it to acme-orders/tsconfig.json. Verified:
  `npm run typecheck:examples` passes and `npx tsc -p` over every examples/1.*/broken
  folder printed byte-identical output (38 lines) before and after.
- The realm what-if is shown with `node:vm` `runInNewContext` (glossed in a code
  comment: "runs code with its own built-ins"); output `true false` for
  `Error.isError` and `instanceof Error`.
- Uncaught-error grep pattern (probed): `grep -E
  '^(importing|quantity|\w+Error|Node\.js)'` keeps the demo's lines, the
  `RangeError: ...` line and `Node.js v26.14.0`; the example throws a built-in
  `RangeError` (the labs' pattern), not a custom class.
- The built-in types table is backed by error-basics.mts's run (`reduce` on `[]`,
  `toFixed(101)`, `JSON.parse("")`, a TDZ read, a thrown string), plus
  `DOMException("stopped", "AbortError")` printing `AbortError: stopped true`
  (`instanceof Error`). `Error.captureStackTrace`/`stackTraceLimit` are named only in a
  code comment (printed `function 10`).
- The testing paragraph shows `assert.throws` with an object matcher including `cause:
  new RangeError(...)` (deep-equal on errors compares name and message; a probe with a
  different cause message failed). No `::: version` callout in the section: the chapter's
  box (1.7.1) already dates `cause` (2022), `AggregateError` (2021) and `Error.isError`
  (2026); the prose says "ES2026" once. 530 prose words (ceiling 540).

## 2026-12-02 — Section 1.7.3 choices

- `Promise.prototype.finally` and optional catch binding are defined in the prose and
  folded into the `try`/`catch`/`finally` glossary row (no separate rows), as the plan's
  term list names only that row and "`unknown` in catch".
- Optional catch binding gets a short `::: version` callout in 1.7.3 (ES2019, from the
  specification's introduction; tc39/proposals finished-proposals.md lists 2019), with
  `useUnknownInCatchVariables` (TypeScript 4.4, default true under `strict`; tsconfig
  reference, checked 2026-12-02), because 1.7.1's box does not list either.
- Examples: finally-order.mts (`f`, `g` with `catch { }`, `counter`, loop with
  `continue`); export-cleanup.mts is async (covers `await` inside `try`), imports
  `ValidationError` from app-error.mts, and wraps with a plain `Error` plus `cause`;
  `Promise.prototype.finally` resets a `busy` flag there; finally-what-ifs.mts holds
  return/throw in `finally`, sync and async generator `finally` on `break`, and
  `Promise.resolve(1).finally(() => 99)`; the mistake is return-without-await.mts
  (`priceBroken: escaped Error: no price for MUG-1`, `priceFixed: 0`; tsc silent,
  shown by typecheck:examples passing).
- examples/1.7/broken/tsconfig.json created as a copy of examples/1.6/broken's with
  the comment naming Chapter 1.7. "Linters" glossed as "code checkers of Chapter 10.8".
- No test file in 1.7.3: the testing paragraph points to `assert.rejects` (Section
  1.6.4) and the connection counter of export-cleanup.mts. 507 prose words (ceiling
  520).

## 2026-12-02 — Section 1.7.4 (Result type)

- "Operational failure" is defined in prose only (no glossary row), as the plan allows.
- The Result types are concrete per file (`QuantityResult`, `LineResult`, `ShipResult`);
  the `|` between object shapes and `ok: true` (exactly `true`) are glossed in a code
  comment with a forward reference to Chapter 1.10.
- csv-lines.mts imports `parseUnitPrice` from supplier-line.mts so the boundary
  translation (throw -> Result with `cause`) is shown in code; line 5's price `12`
  gives `RangeError: not a decimal amount: "12"` as the cause.
- What-ifs "throwing instead" and "returning `undefined`" are one sentence each without
  a separate example (budget); the TS2339 what-if has real output. The capture keeps
  the plan's plain `grep <stem>`, so tsc's second (indented) line naming the
  `ok: false` shape is not shown.
- Testing claim probed (temporary file, deleted): `assert.deepEqual` from
  node:assert/strict treats two failure Results equal when their `ValidationError`s
  have the same message, and unequal when the messages differ.

## 2026-12-02 — Section 1.7.5 (cancellation)

- The abortable `sleep(ms, signal)` lives in a shared, silent module
  examples/1.7/abortable.mts (shown once in the section); cancel-import.mts,
  abort-not-undo.mts, ignored-signal.mts and abort-timeout.test.mts import it. Later
  sections (1.7.6 retry) may import it too.
- One file beyond the plan's list: examples/1.7/abort-what-ifs.mts holds the three
  run-time what-ifs (`fetch` with `AbortSignal.abort()` against http://localhost:9/,
  an already-aborted signal passed to `sleep`, `AbortSignal.any` of two aborted
  signals keeping `Error: first`).
- abort-timeout.test.mts has both plan cases: `AbortSignal.timeout(100)` not aborted
  after `tick(100)`, and a controller aborted by a global `setTimeout` with a
  `DOMException` named `TimeoutError` (not aborted after `tick(49)`, rejected after
  `tick(1)`). Output shown with `grep -E '^✔|^ℹ fail'` and "Durations vary."
- Facts checked on the day: nodejs.org/api/globals.json history (EventTarget and
  AbortController added v15.0.0, stable v15.4.0; `AbortSignal.timeout` v17.3.0;
  `AbortSignal.any` v20.3.0); MDN JSON for AbortSignal/any_static (Baseline high, low
  date 2024-03-19; reason of the first aborted signal) and AbortSignal/timeout_static
  (Baseline high, low date 2024-04-18; `TimeoutError` `DOMException`).
- 547 prose words (ceiling 560). Glossary: four rows (EventTarget and
  `addEventListener`; `AbortController`; `AbortSignal` (`timeout`, `any`);
  cancellation); `Promise.all` row "cancellation, Chapter 1.7" -> "Section 1.7.5".

## 2026-12-02 — Section 1.7.6 (retry with exponential backoff)

- `backoffDelay`, `jittered` and `isRetryable` live in the silent module
  examples/1.7/retry-page.mts with `retryPage`, so retry-page.test.mts can import them
  without demo output; backoff.mts (the smallest example) imports them and prints. The
  section shows retry-page.mts right after the definition, before backoff.mts.
- `RetryOptions.signal` is required (abortable.mts's `sleep` takes a required signal);
  callers that never abort pass `new AbortController().signal`. `random` is required
  (injected). An optional `onRetry(attempt, error, delayMs)` hook, called right before
  each wait, serves the demo's log lines and the tests' gate.
- Test gating: instead of loops of `await Promise.resolve()`, `onRetry` resolves a
  `Promise.withResolvers` gate; because `sleep` (and its `setTimeout`) runs in the
  same synchronous step right after `onRetry`, awaiting the gate guarantees the timer
  exists before `tick`. The plan's "still 2 calls after `tick(199)`" check was
  replaced by recording the delays (`[100, 200]`): a synchronous check right after
  `tick(199)` cannot see a call that would start a microtask later, so it would pass
  even with a wrong delay.
- Glossary: two rows (retry with exponential backoff (code level); jitter, allowed by
  the plan). No `::: version` box: nothing new is version-sensitive.

## 2026-12-02 — Section 1.7.7 (explicit resource management)

- Glossary: the Part plan's combined row is split into four rows (allowed by the
  chapter plan): "explicit resource management; `using` / `await using`", "`Symbol.dispose`
  / `Symbol.asyncDispose` (disposable)", "`DisposableStack` (`AsyncDisposableStack`)",
  "`SuppressedError`". Resource, disposable and lease are glossed inline, not bold, no
  rows (plan: "glossed inline, no rows").
- Verified on 2026-12-02 (plan's "not verified yet" items): the run-time error for
  `using` a value without `[Symbol.dispose]` is `TypeError: Symbol(Symbol.dispose) is
  not a function` (Node.js 26.14.0; broken/using-not-disposable.mts catches and prints
  it); MDN's compat data for `using` lists Chrome/Edge 134 and Firefox 141, no Safari
  (`baseline: false`); the section's version note says only "not Baseline (Safari lacks
  it)", matching 1.7.1's box. nodejs.org/api/fs: `filehandle[Symbol.asyncDispose]()`
  added v20.4.0, no longer experimental v24.2.0; `fs.mkdtempDisposableSync` added
  v24.4.0. The v24.0.0 release notes list "src: enable explicit resource management".
  The version note leaves out `lib` esnext.disposable (a `lib` term, explained in the
  lab, Section 1.7.8).
- masked-error.mts wording: `brokenSave: Error: close failed`; fixed with `using`:
  `fixedSave: SuppressedError: ...`, `error: Error: close failed`, `suppressed: Error:
  save failed`. The step 7 fix keeps both errors; the plan's "close d failed" wording
  is used in using-basics.mts.
- The `_` binding convention appears first in using-basics.mts (`_c`, `_d`, with a code
  comment) and again in lease.mts (`_lease`).

## 2026-12-03 — Section 1.7.8 (guided lab: reliable import)

- API refinements of the plan's prototype shape: `RetryOptions` gains an optional
  `onRetry(attempt, error, delayMs)` hook (as in Section 1.7.6's `retryPage`), used as
  the test gate before `tick` and before an abort, replacing loops of `await
  Promise.resolve()`; the import's retry test records the delays (`[100, 200]`)
  instead of asserting a call count right after `tick(199)` (decision of Section 1.7.6).
  `ImportError`'s constructor is `(message, cause, saved)`; its message is `import
  stopped (N saved): <errorMessage(cause)>`. `ValidationError` takes `ErrorOptions`
  and spreads it with `retryable: false`. `KeyedLock.acquire` waits through a small
  `waitUnlessAborted` helper that removes its abort listener when the turn comes.
- Tests: errors 1, retry 5, lock 3, import-orders 5 new plus the changed 1.6 test:
  `npm test` 164 -> 178 (the prototype had 177). Each new or changed test was also run
  with the lock and the `stop.abort` call removed: the lock test and the failed-save
  and in-flight-abort tests then fail, so they test what they claim. The lab's test
  files ran five times with `--test-timeout=5000`, identical results.
- Glossary: one row "lock, per-key lock" (allowed by the chapter plan); the "race
  condition" row's "a lock is Chapter 1.7" now reads "Section 1.7.8".
- `lib`: `["es2025", "esnext.temporal", "esnext.disposable", "esnext.error"]` in
  acme-orders/tsconfig.json; the examples/tsconfig.json override is gone. Re-probed on
  the day: with `"types": []` and lib es2025, tsc reported TS2318/TS2304 for
  `Disposable` and TS2550 for `Symbol.dispose`; adding esnext.disposable fixed them.
  Every examples/1.*/broken/ tsc output was byte-identical before and after (50 lines).
- acme-orders/README.md unchanged.

## 2026-12-03 — Section 1.7.9 (debugging clinic)

- Example names as planned: clinic-early-release.mts (run five times, identical),
  clinic-serialize.mts, clinic-listeners.mts, clinic-inspect.mts. clinic-serialize and
  clinic-inspect import the shared examples/1.7/app-error.mts, so the subclass's
  `JSON.stringify` output is `{"name":"ValidationError","code":"INVALID_INPUT",
  "retryable":false}` (the plan's probe used a local class with code `INVALID_ORDER`
  and no `retryable`). clinic-listeners reuses abortable.mts's `sleep` as the fix
  (printed `fixed abort listeners: 0`); Node.js 26.14.0 printed no
  MaxListenersExceededWarning for 12 `abort` listeners on an `AbortSignal` (probe:
  empty stderr), so the text says "printed no warning" without explaining why.
- `toLogEntry` caps the cause-chain depth at 5 (a cyclic cause would recurse forever);
  `causeChain` in clinic-inspect uses the same cap.

## 2026-12-03 — Section 1.7.10 (exercises)

- `withConnection(connect, work)` takes an injected `connect` (the plan said
  `withConnection(work)`) so tests choose a connection whose close fails.
- Independent 1 overlaps Section 1.7.4's csv-lines.mts, which already has
  `requireAll`; the exercise therefore parses a whole `sku,quantity` file (blank lines
  skipped, empty file allowed) instead of one line at a time.
- The retry starter defines no `ValidationError` (noUnusedLocals rejects an unused
  class); the reader adds it. Exercise solutions are self-contained (own small error
  classes) rather than importing examples/1.7/app-error.mts.

## 2026-12-03 — Section 1.7.11 (interview questions)

- Answers run 73-82 words (plan: 72-78) with total 976 prose words, under the 1,000
  ceiling; the per-answer range was relaxed so each answer cites a saved file's real
  output.
- Two follow-ups had no saved backing, so two small examples were added (not shown in
  1.7.11, cited by 1.7.14): examples/1.7/finally-never.mts (a never-settling `await`
  skips `finally`; an abortable wait runs it) and examples/1.7/broken/catch-annotated.mts
  (`catch (error: Error)` is TS1196). The broken file adds lines to the
  `npx tsc -p examples/1.7/broken` output; earlier sections filter it by file name, so
  their quoted output is unchanged.

## 2026-12-03 — Section 1.7.12 (self-check quiz)

- No saved file showed a 401 not being retried (Section 1.7.6 states it in prose), so
  question 3 is backed by a new file, examples/1.7/quiz/which-to-retry.mts (uses
  retry-page.mts; 503 retried once and succeeds, invalid row and 401 one call each),
  not shown in Section 1.7.12. Its failures are a plain array of objects (no `Record`,
  a utility type owned by Chapter 1.11).
- No saved run showed TS6133 for an unread `await using` binding, so question 8 is
  backed by examples/1.7/broken/lease-unread.mts (one unread `lease`, one `_lease`;
  a `main` function, not top-level `await`, which Chapter 1.8 owns). The broken
  project's tsc output gains one line; earlier sections filter it by file name, so
  their quoted output is unchanged.
- Q1's second function throws in `try` and returns in `finally` (the plan said "one
  whose `finally` returns"), so the quiz shows that such a return also drops an error.

## 2026-12-03 — Section 1.7.13 further reading

- The plan's TC39 bullet named github.com/tc39/proposal-explicit-resource-management.
  That page could not be fetched from the writing session (the session's proxy refuses
  github.com repository pages), so the bullet links the proposal's specification text
  at https://tc39.es/proposal-explicit-resource-management/ ("ECMAScript Explicit
  Resource Management", HTTP 200 on 2026-12-03), a primary source from the same
  proposal. MDN has both a "JavaScript resource management" guide and a `using`
  reference page; the section links both in one bullet.

## 2026-12-03 — Section 1.7.14 answer key

- The retry-bugs solution test for an abort during the wait no longer relies on the
  5-second test timeout: it records the outcome with `then`, aborts, lets queued
  callbacks run (no timer tick) and asserts `rejected: Error: import cancelled`, then
  ticks 1,000 ms and asserts one call. With bug 3 reintroduced the test fails in about
  0.2 s (the plan's probe failed only at the timeout).
- The guided-1 demo (ex-swallowed-error-demo.mts) prints `  cause: SyntaxError` (the
  cause's name) instead of the 99-character `String(error.cause)` line, so pasted output
  stays within 90 characters.
- The retry-bugs solution keeps the plan's `settle()` helper (five awaited
  `Promise.resolve()`) instead of adding an `onRetry` gate, so its `RetryOptions` stays
  the starter's shape. ex-connection-leak.mts declares no `implements AsyncDisposable`
  (not in the Part 01 TypeScript subset); the `[Symbol.asyncDispose]` method is enough.

## 2026-12-03 — Chapter 1.7 review

- Item A (lab Step 3 output not reproducible from the finished tree), decided by the
  orchestrator under the author's delegation: the command is now
  `npx tsc | grep 'errors.mts.*TS2550' | fold -s -w 90`, which prints the same
  errors.mts lines at any point (Step 7 later adds a second `Error.isError` use in
  import-orders.test.mts). Output reproduced in a scratch copy of acme-orders with
  `"lib": ["es2025", "esnext.temporal"]`; unchanged.
- The 1.7.8 `"types": []` claim was re-verified in a scratch copy (lib without
  esnext.disposable, `"types": []`): tsc reports
  `src/lib/lock.mts(6,36): error TS2304: Cannot find name 'AsyncDisposable'`; the
  sentence now states that result instead of "`Disposable` was an unknown name".

## 2026-12-03 — Chapter 1.8 plan (approved automatically)

Plan: course/plans/chapter-1.8.md. Sections (book/01-javascript-typescript/): 1.8.1 Why
this matters, objectives and prerequisites; 1.8.2 ES modules: import, export and live
bindings; 1.8.3 Loading and evaluation order, top-level await and cycles; 1.8.4 Dynamic
import() and import attributes; 1.8.5 CommonJS, require(esm) and interop; 1.8.6 Module
resolution and package.json exports and imports; 1.8.7 Bundling: bundles, chunks, tree
shaking and source maps; 1.8.8 Guided lab: the core's public API, package entry points
and bundle; 1.8.9 Common mistakes and debugging clinic; 1.8.10 Exercises; 1.8.11
Interview questions; 1.8.12 Self-check quiz; 1.8.13 Summary, cheat sheet and further
reading; 1.8.14 Answer Key.

- Default anatomy mapping with six core sections (14 sections), one per owned topic.
  No deviation from course/plans/part-01.md.
- Terms owned exactly as in part-01.md section 3, including bundle and chunk (author
  requirement, Part 02 review). Ownership move: the 1.8.7 writer rewrites the glossary
  rows "bundle" and "chunk" (now at 2.7.6) as owning rows at 1.8.7, keeping every
  claim of the 2.7.6 refreshers; Section 2.7.6's text is not changed now. For the Part
  01 review: add "(see Section 1.8.7)" to Section 2.7.6 and turn its two "Chapter 1.8"
  references into "Section 1.8.7" (bundling) and "Section 1.8.4" (dynamic `import()`).
  Code splitting, Vite and tsx stay with 2.7.6, 2.1.7 and 2.1.2 (cross-referenced).
- Every "Chapter 1.8" promise found in book/ (multi-line grep 2026-12-03: 1.1.1, 1.1.3,
  1.1.4 (twice), 1.1.8, 1.1.11, 1.6.4, 1.7.7, 2.1.1, 2.1.7, 2.7.1, 2.7.6 (twice),
  2.11.1, 2.11.6, 2.11.14) is picked up by a named section. Glossary reference fixes
  assigned to the 1.8.3 writer: `async`/`await` and "explicit resource management"
  rows ("Chapter 1.8" -> "Section 1.8.3").
- Lab clarifications (plan section 3): no .gitignore change (the root `dist/` rule
  already ignores acme-orders/dist/, probe `git check-ignore -v`); the build config is
  acme-orders/vite.core.config.mts and tsconfig.json `include` becomes
  `["src/**/*.mts", "src/**/*.cts", "vite.core.config.mts"]` so `npm run typecheck`
  checks it (web/ and examples/ set their own `include`; probed); the CommonJS check is
  src/cjs-consumer.cts run by a test in a child `node` process, because tsx's
  `require` loaded a second copy of the module in the prototype (`same? false`);
  import-orders.mts, order.mts and pricing.mts switch `../lib/` to `#lib/`; `exports`
  points at src/index.mts (type stripping inside the repository) and the bundle in
  dist/core/ serves installed consumers.
- Note for the Chapter 1.12 plan: when Zod enters src/ (part-01.md row 1.12), decide
  whether `build:core` bundles it or lists it in `build.rolldownOptions.external`.
- Toolchain findings (probes 2026-12-03): `.cts` files must use `require`/
  `module.exports` (ESM syntax is TS1286; `import = require` and `export =` are TS1294,
  and Node.js rejects `export =`); `require()` is typed `any`, so results are annotated
  `unknown`; TypeScript types an ESM default import of a `.cts` as an empty module; a
  `.mts` that uses `require` or `__dirname` type-checks and fails at run time; Vite's
  default lib-mode target lowers `await using` (Oxc `usingCtx` helper), `node26` keeps
  it; content-hashed chunk names are stable across rebuilds of the same input; the
  1.8.5 writer adds `"1.8/**/*.cts"` and `"1.8/**/*.ts"` to examples/tsconfig.json
  `include` (probed: typecheck:examples passes, broken/ outputs unchanged).
- Lessons of the Chapter 1.1-1.7 reviews applied: four starter files or folders in
  examples/1.8/exercises/ (ex-esm-config, ex-lazy-invoice, ex-cycle, ex-shake); an
  inline-explanation table including jargon, CLI flags and config options; later-owned
  terms (memory 1.9; narrowing 1.10; generics 1.11; declaration files, tsconfig module
  options, schemas 1.12) only named with a forward reference; no `as`; writers leave
  10-20 words under each ceiling; interview answers 72-78 words; test files never
  import demo modules; quiz and Answer Key cite saved files only; build output pasted
  only where deterministic (sizes of the growing core marked as varying, backed by
  `ls`/`grep` checks); shell notation per GUIDE.md section 3, new notation glossed.
- Lab: creates acme-orders/src/index.mts (explicit named re-exports and a lazy
  `exportOrdersCsv`), src/orders/export-csv.mts, src/cjs-consumer.cts,
  vite.core.config.mts (lib mode, `es`, target `node26`, no minify, source maps,
  `[name].js` chunks) and tests; changes package.json (`exports` with `"."` and
  `"./package.json"`, `imports` `#lib/*`, `build:core`). Prototype probed 2026-12-03
  and deleted: `npm test` 182 (baseline 178), test:compiled, typecheck, build:web and
  typecheck:examples pass; dist/core/ held index.js, export-csv.js and two maps.
- Budget 6,640 prose words (Part plan 6,600): 1.8.1 400, core 3,100 (500, 540, 460,
  560, 520, 520), lab 540, clinic 320, exercises 240, interview 1,000, quiz 140,
  summary 200, Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0, TypeScript 6.0.3, @types/node 26.6.6, tsx 4.23.15, Vite
  8.3.8. Verified 2026-12-03 against nodejs.org/api (esm, modules, packages,
  typescript), vite.dev (guide/build, config/build-options), TypeScript release notes
  5.3/5.6/5.8 and tc39/proposals finished-proposals.md (`import()` and `import.meta`
  2020, top-level `await` 2022, import attributes and JSON modules 2025). One bullet
  added to course/versions.md "Runtime facts".

## 2026-12-03 — Section 1.8.2 choices

- Glossary: the Part-plan row "module; ES module (ESM); `import`/`export`; live binding"
  is split into four rows (module, ES module (ESM), `import` / `export`, live binding),
  plus the optional `import.meta` row allowed by the chapter plan, all at 1.8.2.
- The run-time `TypeError: Assignment to constant variable.` for assigning an import
  cannot come from a type-checked file (TS2632), so it is shown by running
  examples/1.8/broken/assign-import.mts with node (the same file gives TS2632);
  live-binding.mts instead shows the read-only namespace object (a write through a
  `Record<string, unknown>` view: `TypeError: Cannot assign to property 'count' of
  [object Module]`).
- The `export *` conflict probe: Node.js 26.14.0 silently leaves the conflicting name
  out of the namespace (`[ 'onlyA' ] false`) and tsc reports TS2308 on the second
  `export *`, so the demo lives in examples/1.8/broken/ (star-a, star-b, star,
  star-main).
- examples/1.8/counter.mts exports `reset()` as the step-7 fix; later sections may reuse
  counter.mts (exports `count`, `increment`, `reset`; prints nothing).

## 2026-12-03 — Section 1.8.3 choices

- MDN's Guide "JavaScript modules" (checked 2026-12-03) now names the phases "module
  graph building, linking, and evaluation" (section "Language versus host
  responsibilities"); the section uses the plan's plain words construct, link, evaluate
  without quoting MDN (word ceiling). Its "Top-level await" section confirms that
  independent sibling modules keep evaluating, as the tla/ demo shows.
- Top-level `await` in a `.cts` file: Node.js 26.14.0 prints `SyntaxError: await is only
  valid in async functions and the top level bodies of modules` (after a "Failed to load
  the ES module" warning, filtered out by the grep), and tsc reports TS1309 "The current
  file is a CommonJS module and cannot use 'await' at the top level." The file lives in
  examples/1.8/broken/tla.cts because examples/tsconfig.json does not include `.cts`
  files until Section 1.8.5, and it fails tsc on purpose.
- The never-settling demo examples/1.8/stuck.mts has its title comment on line 1, so the
  warning names line 2 (`stuck.mts:2`), not line 1 as in the plan's probe.
- The module-map demo (instances.mts) uses `import()` with `string` variables
  (`unknown` results) so tsc does not try to resolve the query string; `import()` is
  glossed in a code comment with a forward reference to Section 1.8.4.
- Cycle detection: madge named in one sentence ("The npm package madge finds cycles");
  no claim about Vite 8 warnings (not probed here; left to 1.8.7/1.8.9 if needed).
- No `::: version` callout in 1.8.3: the 1.8.1 box already states top-level `await` as
  ES2022; the glossary row records Node.js 14.8.0 (unflagged, esm.md history) and the
  exit code 13 (esm.md "Top-level await").
- Glossary: three rows at 1.8.3 (circular dependency (modules), module evaluation
  order, top-level `await`); the `async`/`await` and explicit resource management rows
  now say "Section 1.8.3".

## 2026-12-03 — Section 1.8.4 choices

- Verified on the day: tc39/proposals finished-proposals.md (import attributes and JSON
  modules, 2025; `import()` 2020), nodejs.org/api/esm.md (history: import attributes
  and JSON modules no longer experimental in v23.1.0/v22.12.0/v20.18.3/v18.20.5, import
  assertions dropped in v22.0.0; Node.js supports only `type`, `"json"` and `"text"`,
  text modules Stability 1.0 behind `--experimental-import-text`), TypeScript 5.3
  release notes (`with`, `ImportCallOptions`). Probe with tsc 6.0.3: `module` es2020,
  es2022 and commonjs give TS2823 "Import attributes are only supported when the
  '--module' option is set to 'esnext', 'node18', 'node20', 'nodenext', or 'preserve'.";
  esnext and preserve pass. These go in the section's `::: version` box.
- Added examples/1.8/dynamic-missing.mts (not in the plan's file list) for two planned
  facts: a variable specifier types as `any` (annotated `unknown`) and a missing module
  rejects with `code` `ERR_MODULE_NOT_FOUND`.
- The tenant override lives in examples/1.8/tax-overrides/acme-books.json and is
  loaded through an allowlist `Map` of literal-specifier loaders in tax-table.mts, which
  also serves as the security step's example.
- The TS2349 capture keeps only the first line (`grep 'namespace-call'`); the second
  line holds an absolute path inside `typeof import(...)`.
- Not named (word ceiling): `import defer` and source-phase imports; no browser
  Baseline claims. JSON caching is stated from the module map (Section 1.8.3), no demo.

## 2026-12-03 — Section 1.8.5 choices

- Verified on the day on nodejs.org: modules.md "Loading ECMAScript modules using
  require()" (unflagged v23.0.0/v22.12.0/v20.19.0, no warning since
  v23.5.0/v22.13.0/v20.19.0, no longer experimental since v25.4.0, `"module.exports"`
  interop export since v23.0.0/v22.12.0, `ERR_REQUIRE_ASYNC_MODULE` for top-level
  `await` anywhere in the graph); packages.md "Syntax detection" (default since
  v22.7.0/v20.19.0, Stability 1.2); typescript.md "Determining module system" (`.ts`
  follows `"type"`, `.mts` ESM, `.cts` CommonJS, extensions mandatory in `require`).
- examples/tsconfig.json `include` is now `["**/*.mts", "1.8/**/*.cts", "1.8/**/*.ts"]`;
  `npm run typecheck:examples` passes and every examples/1.*/broken/ tsc output is
  byte-identical except the new 1.8 broken files.
- TypeScript rejects `arguments` at a `.cts` file's top level (TS2304), so the module
  wrapper demo prints the five `typeof`s and not `arguments.length`.
- On Node.js 26.14.0 a named import missing from a `.cts` module prints `SyntaxError:
  The requested module './make-order.cts' does not provide an export named
  'makeOrder'` (not the plan probe's "Named export ... not found" text); tsc reports
  TS2305. Shown in broken/make-order.cts and broken/named-from-cjs.mts (added files).
- ESM syntax under `"type": "commonjs"` lives in examples/1.8/broken/type-commonjs/
  (own package.json) so typecheck:examples (which excludes broken/) never sees it; only
  its Node.js error is shown.
- The `ERR_REQUIRE_ASYNC_MODULE` fix shown is `import()` in the caller
  (examples/1.8/cjs/import-settings.cts); the `async` init function is stated in one
  clause. `process.features.require_module`, `require.resolve`, `cjs-module-lexer`,
  `__esModule` and `--experimental-print-required-tla` (only in pasted output) were not
  named in prose (word ceiling). `createRequire` and `require.cache` are named only.
- Glossary: five rows at 1.8.5: "CommonJS (CJS); `require`", "`require(esm)`",
  "interop (ESM and CommonJS)", "`"type"` field (package.json)", "dual package hazard".

## 2026-12-03 — Section 1.8.6 choices

- Verified on the day on nodejs.org: esm.md "Mandatory file extensions" and
  `import.meta.resolve` (Stability 1.2, returns a string synchronously); packages.md
  (`exports` takes precedence over `main`; adding `exports` blocks unlisted paths,
  `package.json` included, and is likely a breaking change; conditions in object order;
  self-referencing; `#/` imports keys since v25.4.0/v24.14.0); typescript.md "Type
  stripping in dependencies" and "Path aliases"; cli.md `--experimental-package-map`
  (added v26.4.0, Stability 1). typescriptlang.org/tsconfig/moduleResolution: `node16`/
  `nodenext` follow Node.js's import and require algorithms and support `exports` and
  `imports`. `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` re-probed in the scratch
  folder (only the code is named in prose; no output pasted).
- money-kit/package.json and condition-order/package.json have no `"private"` field
  (avoids a gloss; nothing installs them). The `./legacy` conditional entry stays in
  1.8.6 (not moved to the clinic); `createRequire` gives the `require` side in one file.
- tsc TS2307 for a literal deep import `money-kit/src/internal/round.mts` was probed
  (temporary file, deleted) and is named only in the deep-import.mts comment.
- `--experimental-strip-private-modules`, the `node` condition demo and `#/` keys in
  code were not shown (word ceiling); the `node` and `types` conditions are named.
- Glossary: five rows at 1.8.6: "module specifier", "module resolution (runtime)",
  "package.json `exports`" (conditional exports and subpath patterns inside it),
  "package.json `imports` (`#` specifiers)", "self-reference (packages)".

## 2026-12-03 — Section 1.8.7 choices

- Verified on the day on vite.dev: config/build-options (`build.target` default
  `'baseline-widely-available'` = chrome111, edge111, firefox114, safari16.4, ios16.4,
  transformed with Oxc; `build.sourcemap` `boolean | 'inline' | 'hidden'`, default
  `false`; `build.minify` default `'oxc'`, no whitespace minification for lib `es`;
  `build.rolldownOptions`, `build.rollupOptions` deprecated alias; `build.lib` shape)
  and guide/build (library mode "browser-oriented", tsdown or Rolldown for non-browser
  libraries; "does not cover polyfills"); nodejs.org/api/cli `--enable-source-maps`.
  `npx vite build --help` (8.3.8) lists `--target`, `--minify`, `--sourcemap`; the
  what-ifs use `--minify` and `--target` on the command line, which override the
  config (runs show it).
- Determinism: Vite's file lines and content hashes are identical across rebuilds and
  from a second copy of the repository at another absolute path (the module comments
  in the output are cwd-relative); every pasted block starts with its own build, and
  the blocks give identical output in forward and reverse order (checked five times).
  The varying `built in` time is dropped with `grep dist/`.
- Examples: split/ (totals.mts has an unused `averageCents` so the realistic demo also
  shows tree shaking, matching Figure 1.8.2), shaking/, shaking-false/ (the mistake) and
  shaking-listed/ (the fix) as copies rather than a what-if inside shaking/, because
  `sideEffects` is read from the nearest package.json of the module; sourcemap/ (the
  clinic, Section 1.8.9, can reuse it), lowering/, variable-import/. `sideEffects`
  array paths are relative to the package.json that holds them (probe: `"./register.mts"`,
  `"register.mts"` and `"*register.mts"` kept the module; `"./lib/register.mts"` did
  not). A template-literal specifier (`./lib/${name}.mts`) made every matching file a
  chunk through a Rolldown helper; a plain variable was left as written; only the latter
  is shown (Section 1.8.4's promise).
- Finding for the author (not in the book): with Vite 8.3.8, a module-top-level `using`
  or `await using` declaration is emitted as `var` when the target supports the syntax
  (node24/node26), so the resource is never disposed (probe: "lease released" missing
  from the bundle's output; with `node22` the `usingCtx` helper disposes correctly;
  inside a function the declaration is kept and disposed). lowering/ therefore puts
  `await using` inside a function. Relevant to Section 1.8.3 (top-level `await using`
  in scripts) and to the lab (src/ has none at top level); the Part 01 review decides
  whether the book should mention it.
- Glossary: "bundle" and "chunk" moved from 2.7.6 to 1.8.7 (meaning kept: the file or
  files a build tool such as Vite makes from your modules; one of several output files,
  each dynamic `import()` target its own chunk, downloaded or loaded on first use, code
  splitting Section 2.7.6), adding what 1.8.7 teaches. New rows: bundler, tree shaking,
  `sideEffects` field (package.json), source map. No "library mode" row (glossed inside
  the bundler row). Book text of Part 02 is unchanged; for the Part 01 review: Section
  2.7.6 lines 12-15 need "(see Section 1.8.7)" after the bundle/chunk definitions,
  "bundling: Chapter 1.8" -> "Section 1.8.7" and "`import()` target (Chapter 1.8)" ->
  "Section 1.8.4"; Section 2.1.7 line 13 "(see Chapter 1.8)" -> "(see Section 1.8.7)".
- Not named (word ceiling): `build.outDir`, `build.rolldownOptions` and
  `chunkFileNames` (the lab introduces them), `/* @__PURE__ */`, `'inline'` maps.
  `npx` is glossed here ("runs a tool installed in `node_modules`").

## 2026-12-03 — Section 1.8.8 choices

- Lab as planned (no deviation from course/plans/chapter-1.8.md). Public API: the
  prototype's 13 runtime exports (`AppError`, `ImportError`, `KeyedLock`, `Order`,
  `ValidationError`, `addMoney`, `createPricer`, `exportOrdersCsv`, `formatMoney`,
  `importFromSupplier`, `importOrders`, `money`, `parseMoney`) plus the types `Money`,
  `OrderSnapshot`, `OrderStatus`, `PricedLine`, `Pricer`, `PricerDeps`, `PricingPolicy`,
  `Quote`, `ImportOptions`, `FeedPage`, `SupplierFeed`, `ErrorCode`. Nothing added for
  Part 04 (`createTenantOrderNumbers`, `createSupplierFeed`): the export-name test
  makes adding them a deliberate later change.
- export-csv.mts quotes on `/[",\r\n]/` (RFC 4180 lists CR and LF) and ends lines with
  `\n`, not RFC 4180's CRLF (a code comment says so). CSV injection is named in the
  lab's "does not solve" paragraph (Chapter 8.2), not neutralized.
- Tests: 6 new (src/index.test.mts 4, src/orders/export-csv.test.mts 2): 178 -> 184.
  The CommonJS consumer prints a header line produced through the required API
  (`exportOrdersCsv([])`), so no class is constructed through `unknown`.
- Bundle smoke test in the text: `node -e` requires dist/core/index.js and prints the
  CSV header (also proves the chunk loads through `require(esm)`), instead of
  `typeof core.exportOrdersCsv`; the lazy import is shown with `grep -o` rather than
  `grep -n`, whose line number grows with the core; `npm run build:web` is shown as
  `exit code: 0` rather than a file count. The build:core output is pasted once with
  "sizes and time vary as the core grows".
- Vite 8.3.8 top-level `using` issue (1.8.7 choices): src/ has no top-level `using` or
  `await using` (the only one is inside `importFromSupplier`); the bundle keeps it
  (`grep -c "await using"` 1) and disposes it (scratch check: the bundle's
  `importFromSupplier` released the lock, `isLocked` false after the import). Not
  mentioned in the book (the Part 01 review decides).
- `git check-ignore -v` from acme-orders/ prints `.gitignore:3:dist/` (the plan expected
  `../.gitignore:3:dist/`); the real line is pasted.
- acme-orders/README.md and GUIDE.md section 3 gain one `npm run build:core` line each.

## 2026-12-03 — Section 1.8.9 choices

- The clinic's inspection example is examples/1.8/dual/inspect.mts, not
  examples/1.8/clinic-inspect.mts (the plan allows renaming): `"dual-demo"` resolves
  only inside dual/ (self-reference), and comparing `import.meta.resolve` with
  `require.resolve` there diagnoses the clinic's own hazard.
- The fixed dual package lives in examples/1.8/dual-fixed/ (package name `dual-fixed`,
  no errors.cts); the re-export alternative is not shown (unprobed).
- The source-map mistake reuses examples/1.8/sourcemap/ from Section 1.8.7 and adds
  only `NODE_OPTIONS`; `--trace-require-module=all` is demonstrated on
  cjs/legacy-report.cts, a real CommonJS caller, because Node.js labels a
  `createRequire` caller "CommonJS module" in that warning, which would confuse.

## 2026-12-03 — Section 1.8.10 choices

- Starters print their bug without a stack trace: ex-esm-config.mts catches and prints
  `String(error)`; ex-cycle/main.mts enters the graph with `await import()` inside
  `try`/`catch`, so the TDZ error is printed, not thrown (a static import's error
  cannot be caught by the importing module).
- ex-lazy-invoice/ separates `invoices.mts` (exports `renderInvoice`, silent) from
  `main.mts` (the demo), so the solution test never imports a module that prints.
- The shake solution test builds in memory with Vite's `build()` and `write: false`,
  so running tests never writes `dist/`. Exercise commands use `--test-timeout=20000`.

## 2026-12-03 — Section 1.8.11 (interview questions)

- Answers run 71-79 words (plan: 72-78), 934 prose words in total, under the 1,000
  ceiling; questions 5 and 9 (79 words) run one word long and question 4 (71) one
  short, so each cites a saved file's real output without padding.
- Question 9 cites the ex-shake exercise starter (a default object of six helpers keeps
  all seven functions in the bundle) as the second thing that defeats tree shaking;
  the 1.8.10 notes already record that output. No new examples: every follow-up is
  backed by an existing saved file (plan section 7, "Interview follow-up notes").

## 2026-12-03 — Section 1.8.12 (self-check quiz)

- Questions 2 and 5 are backed by two small saved folders that 1.8.12 does not show:
  examples/1.8/quiz/extension-search/ and examples/1.8/quiz/type-module/. A probe
  showed that CommonJS `require("./x")` adds only `.js`, `.json` and `.node`, not
  `.cts`, so the extension-search target is vat.js under a `"type": "commonjs"`
  package.json; import-vat.mts uses a variable specifier so tsc does not reject the
  failing import (TS2835) and typecheck:examples stays green.
- Question 3 asks only what happens (the 1.8.5 cjs/ files back the answer); the
  Answer Key must not repeat Exercise "Independent: a CommonJS caller"'s code.

## 2026-12-03 — Section 1.8.13 (summary, cheat sheet, further reading)

- The cheat sheet imports its own data file, examples/1.8/cheat-sheet-rates.json (same
  content as tax-rates.json), and its own silent helper, cheat-sheet-lib.mts, so it
  depends on no other example. Rules that need a package, a cycle, a failing import or
  a build (top-level `await` in libraries, cycles, file kinds, `exports`/`imports`,
  bundling) are stated in comments only, with their error codes; the runnable parts
  print deterministic values (`path.basename(import.meta.dirname)` instead of a path).
- Further reading: seven bullets. The TypeScript handbook "Modules - Reference" and
  "Modules - Theory" pages load (HTTP 200) but are left to Chapter 1.12, which owns the
  tsconfig module options (plan section 1, 1.8.13 bullet allows this). MDN has a
  dedicated "Import attributes" page (Statements/import/with), linked instead of the
  `import` page's section. The ECMA-262 link uses the anchor #sec-modules without a
  section number, because the living draft renumbers clauses.

## 2026-12-03 — Section 1.8.14 answer key

- Solutions recreated from the plan's exercise solution notes in examples/1.8/solutions/.
  Small deviations: the ex-cycle tests import the three modules as namespaces (`import *
  as`) so each file's first import is its own module; ex-shake/bundle.test.mts also
  asserts `function init(` and counts `formats registered` with `split` (no regular
  expression flags to gloss); ex-units-pkg's deep-import comment cites Section 1.8.6.
- Prose claims that rested only on deleted mutation probes are stated as reasoning, not
  as run results: the cycle answer says each test file is its own process, and the
  shake answer says `sideEffects` states intent while named exports and `init()` do the
  shaking (re-probed: the test still passes without utils/package.json; not quoted).
- The ERR_REQUIRE_ASYNC_MODULE output (folded lines end in spaces) is not pasted; quiz
  answer 3 and the CommonJS-caller solution cite the saved files and the passing test.

## 2026-12-03 — Chapter 1.8 review: fixes and decisions A and B

The author delegated the review's "Needs author decision" items to the orchestrator.

- Fixes applied from reviews/chapter-1.8.md, findings 1-12 (nits included). Finding 6's
  suggested objective line was 97 characters, so it reads "predict evaluation order,
  ..." (90). Finding 10's table row fits in 90 characters as "`.js`, `.ts`, no
  `"type"` | ES module if ESM syntax (syntax detection), else CommonJS". Finding 12
  `catch`: the chapter uses `catch (error)` (the book's majority form and the form in
  sourcemap/, whose map size is pasted); live-binding.mts, broken/assign-import.mts and
  quiz/extension-search/import-vat.mts changed, outputs unchanged. Finding 11's RFC 4180
  gloss changed acme-orders/src/orders/export-csv.mts, so the export-csv map grew from
  1.66 kB to 1.68 kB; the 1.8.8 build:core output was re-run and re-pasted.
- Addendum to the 1.8.12 entry (the log is append-only): examples/1.8/quiz/type-module/
  where.js is also a hand-written `.js` source, allowed for the same reason as
  extension-search/vat.js (the question is about how Node.js treats a `.js` file).
- Decision A: Section 1.8.7 gets examples/1.8/top-level-using/ (startup.mts's lease
  plus an "opened" line, lowering/'s `node26` config) and a `::: version` callout after
  the lowering what-if: on Vite 8.3.8 the module-top-level `await using` became a plain
  `openLease();` call and the bundle never prints `lease released` (the source does);
  advice: keep `using` inside functions in code you bundle. Only the `node26` case is
  claimed (reproduced on the day); build output is under dist/ (gitignored) and its
  paths are cwd-relative. Re-check on any Vite upgrade.
- Decision B: Section 1.8.7's testing paragraph says the bundle of Section 1.8.3's
  cycle/ hides its `ReferenceError` with no warning, backed by examples/1.8/cycle-bundled/
  (a config whose entry is ../cycle/main.mts): the build log (minus the time line) has
  no warning and the bundle prints `order total 42.50 EUR`.
- Word budget: after trimming 1.8.7 (motivation picture, the step 7 symptom's aside,
  a shorter content-hash sentence) A and B still need about 35 words over the 520
  ceiling, so 1.8.7's ceiling is raised by 40 to 560 in course/plans/chapter-1.8.md
  (chapter plan total 6,680). 1.8.7 lands at 554; the chapter at 6,473 (5,500-7,000).

## 2026-12-03 — Chapter 1.9 plan (approved automatically)

Plan: course/plans/chapter-1.9.md. Sections (book/01-javascript-typescript/): 1.9.1 Why
this matters, objectives and prerequisites; 1.9.2 Stack, heap and garbage collection;
1.9.3 Memory leaks and bounded caches; 1.9.4 Weak references: WeakMap, WeakSet, WeakRef
and FinalizationRegistry; 1.9.5 Inside V8: JIT tiers, hidden classes and inline caches;
1.9.6 Measuring performance: microbenchmarks, performance.now and warm-up; 1.9.7 Guided
lab: a price-list LRU cache, a weak total cache and a benchmark; 1.9.8 Common mistakes
and debugging clinic; 1.9.9 Exercises; 1.9.10 Interview questions; 1.9.11 Self-check
quiz; 1.9.12 Summary, cheat sheet and further reading; 1.9.13 Answer Key.

- Default anatomy mapping with five core sections (13 sections, as Chapter 1.5 with the
  same 6,300 budget). No deviation from course/plans/part-01.md. The LRU cache (owned
  by 1.9) is defined in 1.9.3 as the fix for the unbounded-map leak; memoization stays
  Section 2.10.3's (cross-referenced; the weak total cache is "memoization keyed by an
  object"); heap snapshots, CPU profiles and production leak hunting stay Chapter
  4.10's (named only).
- Determinism rules (plan section 1), because memory and speed vary: reachability is
  shown with WeakRef probes after `collect()` (one macrotask, then `gc()` under
  `node --expose-gc`; the wait is the specification's kept-objects rule) or with
  `v8.queryObjects` counts; heap growth and timings are printed only as booleans with
  wide margins (thresholds at most one fifth of the smallest probed ratio) or counts;
  medians only behind a `--times` flag; JIT behavior only through `--trace-opt`/
  `--trace-deopt` filtered to the demo's function names and stable words
  (`optimization to MAGLEV`, `reason: wrong map`); heap-limit crashes only through
  `grep -o "JavaScript heap out of memory"` (the FATAL prefix varied; bash prints an
  `Aborted` job line with a process id outside a pipeline); FinalizationRegistry
  callbacks never in pasted output; heap snapshots and profiles described, not pasted.
  Each writer runs every example at least five times.
- V8 tier names verified on v8.dev on 2026-12-03 (the Part plan's "to verify at chapter
  time" item): Ignition (interpreter, 2016 post), Sparkplug (baseline, 2021), Maglev
  (optimizing, Chrome M117, 2023-12-05 post), TurboFan (top tier; Turboshaft backend,
  2025-03-25 post); all on by default in Node.js 26.14.0 (`node --v8-options`).
  "Megamorphic" is not used (no v8.dev source found; mathiasbynens.be not reachable).
- Every "Chapter 1.9" promise found in book/ (multi-line grep 2026-12-03: 1.1.4,
  1.1.5, 1.1.11, 1.1.14, 1.2.2, 1.3.2, 1.3.3 (twice), 1.3.4, 1.3.6, 1.3.7, 1.3.8,
  1.3.14, 1.5.3 (twice), 1.5.4, 1.5.5, 1.5.6, 1.5.7, 1.5.13, 1.6.3, 1.7.2, 1.7.3,
  1.7.4, 1.7.5, 1.7.7, 1.7.9, 1.8.3, 1.8.4, 2.4.1, 2.4.2, 2.10.1) is mapped to a
  section in the plan. Glossary reference fixes assigned: `Map` row (1.9.3 writer) and
  "prototype" row (1.9.5 writer), "Chapter 1.9" -> section. For the Part 01 review:
  acme-orders/src/lib/read-only-view.mts line 5 ("a cache keyed by object needs
  WeakMap, Chapter 1.9") becomes "Section 1.9.4" (Challenge 1 builds that cache in
  examples/1.9/exercises/ex-read-only-cache/).
- Lab clarifications (plan section 3): `PriceList` (`ReadonlyMap<string, number>`) is
  declared in src/lib/lru-cache.mts because the cache stays non-generic until Chapter
  1.11 (note for the 1.11 plan: the generic `LruCache` may move `PriceList` to the
  pricing module); src/index.mts is unchanged (its export list is a tested contract;
  the caches are wired by Part 04); the leak regression test uses `v8.queryObjects`
  (works under tsx) and the bench uses `--expose-gc` through
  `"bench": "node --expose-gc src/perf/bench-pricing.mts"`; the bench never runs in
  `npm test`. No tsconfig change (src/perf/ is under `src/**/*.mts`).
- Lessons of the Chapter 1.1-1.8 reviews applied: four starter files or folders in
  examples/1.9/exercises/ (ex-listener-leak, ex-lru-peek, ex-read-only-cache,
  ex-shape-deopt); an inline-explanation table including jargon, CLI flags and V8
  options; later-owned terms (narrowing 1.10; generics 1.11) only with the allowed
  line; no `as` (the deopt demo changes property order, not types; no `NodeJS.Timeout`
  or `ReturnType`: functions return a `stop` function); writers leave 10-20 words under
  each ceiling; interview answers 72-78 words; test files never import demo modules;
  quiz and Answer Key cite saved files only; shell notation per GUIDE.md section 3,
  new notation glossed; tools named (tinybench 6.2.5, mitata 1.0.34) verified on the
  npm registry.
- Lab: creates acme-orders/src/lib/lru-cache.mts (`LruCache`, `PriceList`,
  `CacheStats`), src/orders/total-cache.mts (`TotalCache`, `WeakMap<Order, Quote>`,
  non-draft orders only), tests for both (including a `queryObjects` leak regression
  test) and src/perf/bench-pricing.mts; changes package.json (`bench`). Prototype
  probed 2026-12-03 and deleted: `npm test` 188 (baseline 184), typecheck and
  typecheck:examples pass; `npm run bench -- --times` identical in five runs except
  the `time:` line.
- Budget 6,280 prose words (Part plan 6,300): 1.9.1 380, core 2,760 (560, 580, 540,
  560, 520), lab 540, clinic 320, exercises 240, interview 1,000, quiz 140, summary
  200, Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions: Node.js 26.14.0 (V8 14.6.202.34-node.58), TypeScript 6.0.3, @types/node
  26.6.6, tsx 4.23.15. Verified 2026-12-03 against v8.dev (maglev, sparkplug,
  ignition-interpreter, leaving-the-sea-of-nodes, trash-talk, fast-properties,
  elements-kinds), MDN (Memory management, WeakMap, WeakSet, WeakRef,
  FinalizationRegistry, performance.now, Object.setPrototypeOf), tc39.es/ecma262,
  finished-proposals.md (WeakRefs 2021, Symbols as WeakMap keys 2023) and nodejs.org/api
  (cli, v8, perf_hooks, process). One bullet added to course/versions.md "Runtime
  facts".

## 2026-12-03 — Section 1.9.2 choices

- Glossary: the Part-plan row is split into "garbage collection", "reachability",
  "mark-and-sweep" and "generational garbage collection"; optional rows "allocation"
  and "stack and heap (memory)" added. No `--expose-gc` row (glossed in the
  gc-helper.mts comment and the "garbage collection" row).
- Examples: the planned what-ifs live in one extra file,
  examples/1.9/reachability-what-ifs.mts (module-level array and live closure:
  `false`, `false`). generations.mts keeps every hundredth line with a 1,000-element
  price history so Mark-Compact runs on its own: the command uses `--trace-gc` without
  `--expose-gc` (no forced collection in the output); identical in 15 runs.
- The missing-flag what-if is captured with `2>&1 | grep "^Error"`: the plan's
  `'^([A-Za-z]+Error|Error \[)'` pattern does not match a plain `Error:` line.
- Not used in 1.9.2 (words): the optional call `?.()` what-if and `v8.queryObjects`
  in the testing paragraph (Section 1.9.3 introduces it). `sort -u` is glossed here,
  at its first use, instead of in 1.9.5.

## 2026-12-03 — Section 1.9.3 choices

- `v8.queryObjects`: nodejs.org/api/v8 (and the latest-v26.x page) says "no longer
  experimental" since v25.4.0/v24.13.1, but Node.js 26.14.0 still prints
  `ExperimentalWarning: v8.queryObjects() is an experimental feature ...` (with a
  process id) on stderr. 1.9.3 states both facts in a version note and runs
  quote-cache.mts with `--disable-warning=ExperimentalWarning` (stable since 26.7.0,
  nodejs.org/api/cli). The plan's "stable since 25.4.0" wording is not used. The 1.9.7
  writer checks whether the warning appears in `npm test` output and handles it.
- Shared environment: the plan's timer probe (`collected after stop(): true`) holds
  only when the timer callback is not created in the same call as `stop`. When
  `refreshEvery` creates both the tick (captures `prices`) and `stop` (captures
  `handle`), `stop` keeps `prices` alive after `clearInterval` (`false`, five runs).
  shared-environment.mts shows that case; timer-leak.mts passes a ready-made tick to
  `every(ms, tick)` so `stop`'s environment holds only `handle`.
- Glossary: optional `v8.queryObjects` row added. `Map` row reference changed to
  Section 1.9.3.
- quote-cache-bounded.mts uses 750 regular ids (`request % 750`; 750 is not a
  multiple of 4, so all 750 occur) and a one-off id every fourth request; capacity
  1,000 gives hits 4625, misses 5375, evictions 4375 (deterministic). A probe (not in
  the book) showed every repeat hits without the one-offs or at capacity 2,000; the
  text only says one-offs can push regulars out.
- Not used (words): the optional call `?.()`; FIFO/LFU/TTL are one clause each.

## 2026-12-03 — Section 1.9.4 choices

- ECMAScript editions: symbols as WeakMap keys 2023 and WeakRefs 2021 re-verified in
  tc39/proposals finished-proposals.md. `WeakMap`/`WeakSet` as ES2015 could not be
  verified on an allowed page (262.ecma-international.org and ecma-international.org
  unreachable; tc39.es/ecma262/2015/ is 404; MDN cites only the current spec; the
  ES2016 introduction lists "maps, sets" for the sixth edition but not weak
  collections), so the year is not stated. The 1.9.4 version note states only the
  2023 fact (1.9.1's box already states 2021).
- Spec facts checked on tc39.es/ecma262 (2026-12-03): CanBeHeldWeakly (objects, and
  symbols whose KeyForSymbol is undefined), AddToKeptObjects ("point strongly at the
  target until ClearKeptObjects"), HostEnqueueFinalizationRegistryCleanupJob ("at
  some future time, if possible"). MDN WeakRef "Avoid where possible" checked.
- Glossary: the Part-plan row is split into four rows (`WeakMap`, `WeakSet`,
  `WeakRef`, `FinalizationRegistry`); weak reference, can be held weakly and the
  kept-objects rule are glossed inline and inside those rows.
- Run-time string and `Symbol.for` keys are shown with `Reflect.apply(totals.set,
  totals, [key, 1_250])` (Section 1.3.7's Reflect), which type-checks without `as`;
  both give `TypeError: Invalid value used as weak map key`. The non-registered symbol
  key uses its own `WeakMap<symbol, number>` because `WeakMap<object, number>` rejects
  a symbol. TS2345 names `'object'` (the declared key type), not `WeakKey`.
- examples/1.9/broken/tsconfig.json created (copy of 1.8's, `include` `["*.mts"]`).
- weakref-same-job.mts calls `globalThis.gc` directly (with the same check as
  `collect()`) for the same-job collection; it prints "alive ..." booleans.
- The weak-collection GC cost sentence is omitted (no v8.dev source checked); the
  performance paragraph says no speed claim is made and points to Section 1.9.6.
- The plan's "hits 0" for fresh-key.mts is shown as "computed: 3" (no hit counter).

## 2026-12-03 — Section 1.9.5 choices

- Sources re-fetched on v8.dev on 2026-12-03 (dates from each page): Maglev
  (2023-12-05; "All JavaScript code is first compiled to ignition bytecode"; shape
  check plus LoadField; 10x slower than Sparkplug and 10x faster than TurboFan to
  compile; deoptimization), Sparkplug (2021-05-27; non-optimising; register-based
  interpreter holding function locals; feedback vector "stores object shape data"),
  Ignition (2016-08-23), leaving-the-sea-of-nodes (2025-03-25; TurboFan's JavaScript
  backend uses Turboshaft), fast-properties (2017-08-30; HiddenClass with prototype
  reference, transition tree, slow/dictionary properties, "inline caches don't work
  with dictionary properties"), elements-kinds (2017-09-12; IC, monomorphic,
  polymorphic). "Megamorphic" appears in none of them, so it is not used. MDN
  `Object.setPrototypeOf` "a very slow operation" and nodejs.org cli `--jitless`
  ("the performance impact may be severe") checked.
- Trace captures (all five run 5 times on 26.14.0, identical): filters are `grep` on
  the demo's function names plus `grep -oE` on `optimization to [A-Z_]+` and
  `reason: [a-z ]+`, then `sort -u`. The marking target on 26.14.0 is `TURBOFAN_JS`
  (not `TURBOFAN` as the plan's probe wrote). The tiers demo prints only `run`
  (`lineTotal` showed only MAGLEV marking there).
- Realistic example is order-shapes.mts (bailout lines filtered: only `sumImported`,
  `reason: wrong map`; the all-properties factory version has none).
- `delete` what-if probed: deleting the last-added property inside the hot loop gave
  no deoptimization line; deleting a non-last property after the loop gave a
  "marking dependent code ... totalOf ... for deoptimization, reason: dependent
  prototype chain changed" line (absent without the `delete`). The book shows the
  latter and calls the reason text V8's own; no internal cause is claimed. Class
  instances with `string` vs `undefined` in one field: no deoptimization line.
- Glossary: the Part-plan row is split into four rows (JIT tiers, hidden class
  (shape), inline cache (IC), deoptimization); the prototype row now cites Section
  1.9.5. The figure and the tiers table are the section's one figure and one table.

## 2026-12-03 — Section 1.9.6 choices

- Thresholds follow the "at most one fifth of the smallest observed ratio" rule, from
  runs on 26.14.0 (raw medians via `--times`, never pasted): Proxy read 67-74x
  (10x kept); `Array.find` / `Map.get` 666-895x (10x kept); throw-and-catch /
  result object 35-81x, so the boolean is "at least 5x" (not the plan's 10x); cold
  first call / warm median 54-128x after `warmup: 200` (with `warmup: 50` the warm
  median was bimodal, 0.08 or 0.6 ms), so the boolean is "more than 5x" (not 3x).
- "First call slower than the second" was dropped: `false` in one of eight runs.
- The plan's deterministic symptom for the cold single-sample mistake does not exist:
  examples/1.9/cold-benchmark.mts printed `cached version faster: true` in 27 of 30
  runs and `false` in 3 (first call about 5 ms, second about 3.5 ms). Per the plan's
  fallback, its output is not pasted; the text states the counts and diagnoses with
  cold-vs-warm.mts's boolean. The fix, cold-benchmark-fixed.mts, measures both
  versions on new orders (every call misses: `cache misses: 221`) and prints
  `cached version at least 2x faster: false` (ratio about 1.0).
- `--times` runs are described, not shown (task instruction overrides the plan's
  "shown once"). The harness is examples/1.9/measure.mts (`measure(run, { warmup,
  samples })` returns the median in ms; `sinkValue()`; `globalThis.gc?.()` before
  sampling). The lab copies it.
- Verified 2026-12-03: nodejs.org perf_hooks (`performance.now()`: "high resolution
  millisecond timestamp, where 0 represents the start of the current `node` process"),
  MDN Performance.now (Date.now follows clock adjustments; not limited to 1 ms),
  nodejs.org cli (`--cpu-prof` stable since v22.4.0 / v20.16.0), npm registry
  (tinybench 6.2.5, mitata 1.0.34).

## 2026-12-03 — Section 1.9.7 choices

- `npm test` output: with the `queryObjects` leak test, `npm test` printed
  `(node:<pid>) ExperimentalWarning: v8.queryObjects() is an experimental feature ...`
  among the test lines on Node.js 26.14.0 (the test runner forwards the child's
  stderr). Both `test` and `test:compiled` scripts now start
  `tsx --disable-warning=ExperimentalWarning` (tsx passes the option to every test
  process; the warning line disappears). It hides every ExperimentalWarning in test
  runs, stated in the text. Remove the flag once Node.js stops printing the warning
  (the docs already call `queryObjects` stable since 25.4.0).
- Tests: 5 for lru-cache, 3 for total-cache (plan prototype had 3 + 1); `npm test` 184
  -> 192. The leak test checks `queryObjects(Order)` is +1000 while the orders are
  held (inside a helper) and back to the start afterwards, so a wrong class or a
  `Map` swap fails it.
- `LruCache` (src/lib/lru-cache.mts) adds `delete(key): boolean` beyond 1.9.3's
  example and drops its `has`; capacity must be a positive safe integer.
- `TotalCache` caches placed and cancelled orders (cancel() works on drafts, and
  addLine refuses on any non-draft); the quote is locked at the first read after
  leaving draft (header comment states the policy).
- Bench (src/perf/bench-pricing.mts): price lists of 1,000 SKUs (5,000 made a run take
  about 6 s); skewed workload (t1/t2 99 of 100 lookups, every hundredth t3/t4/t5 in
  turn) gives loads 22, hits 1978, misses 22, evictions 19; cyclic over capacity + 1
  gives 0 hits, 2000 misses, 1997 evictions. "cached at least 10x faster" from medians
  (ratios 71-80x in ten `--times` runs, so 10x is under one fifth). The memory check
  uses WeakRef probes (10 of the 1,000 orders) after a macrotask and `gc()`, not
  `queryObjects`, so the bench needs no warning flag. `--times` is described only.
  `npm run bench` output identical in 7 runs.
- acme-orders/README.md and GUIDE.md section 3 gain one `npm run bench` line each.

## 2026-12-03 — Section 1.9.8 clinic

- The clinic shows only the main fix for each mistake in code; the alternative fix for
  the unsubscribe leak (a `let` reference set to `undefined` after calling
  `unsubscribe()`) was probed (`true` in five runs) and is stated in prose only. The
  fixed files' changed lines appear as `// excerpt:` blocks, unindented under a
  comment naming the enclosing loop. Every pasted line was identical in five runs on
  Node.js 26.14.0.

## 2026-12-03 — Section 1.9.9 exercises

- Guided 1 (listener leak) is fixed with a `signal` parameter only, not a returned
  `stop()`: a caller that keeps `stop` keeps the listener's closure (Section 1.9.8,
  item 1). On Node.js 26.14.0 the `queryObjects` count after `abort()` stays at 100
  until one macrotask has passed, then reads 0; the exercise text tells the reader to
  wait one macrotask. Node.js's internal reason was not verified and is not stated.
- The shape-deopt starter builds the discounted line before the hot loop and gives
  every input row a `discountMinor` (0 = none): built last, the deopt landed in
  `buildLine` and `lineTotal` was only marked "dependent prototype chain changed";
  this layout makes `lineTotal` report `reason: wrong map` in five of five runs.
- The `structuredClone` demo times 100 copies per sample (single copies are too short
  for `performance.now()`); ratios 284-407, so "at least 10x" stays under one fifth.
- Starters print MaxListenersExceededWarning (ex-listener-leak.mts, stderr, with a
  process id); later sections paste only stdout or a grep of the stable phrase.

## 2026-12-03 — Section 1.9.11 quiz

- Added examples/1.9/quiz/q2-weak-api.mts (not shown in the quiz) so that answer 2
  (a WeakMap has no `size`, iteration or `clear()`) cites a saved file's real output;
  no existing example printed it. The other prose answers cite files of Sections
  1.9.2-1.9.6, re-run on the day.

## 2026-12-04 — Section 1.9.13 Answer Key

- Interview follow-up 9 (no deoptimization without `delete`) cites Section 1.9.5's
  prose ("without the `delete`, no line") instead of a new example; the saved
  shape-what-ifs.mts trace backs the `delete` case.
- ex-lru-peek solution: `capacity` becomes `#capacity` with a getter, and
  `#evictOverflow()` (a loop) sits right after `resize()` so one `// excerpt:` shows
  `set`, `resize` and the loop. ex-weak-totals.test.mts's `TestOrder` class has the
  fields of `OrderRow` without `implements` (not taught in Part 01 so far).
- The listener-leak demo is pasted with `2>/dev/null` (the MaxListenersExceededWarning
  goes to stderr with a process id); the test's copy is removed by the `grep` filter.
- The structuredClone demo printed `true` in ten runs (with and without
  `--expose-gc`); three `--times` runs gave ratios 752-767, so "at least 10x" holds.

## 2026-12-04 — Chapter 1.9 review

- Findings 1-9 of reviews/chapter-1.9.md applied. tiers.mts runs `run` 2,000 times and
  its capture drops the `reason:` line (`hot and stable` is still shown by
  deopt-shape.mts); order-shapes.mts loops 3,000 times. Both captures identical in 40
  of 40 runs, checked twice.
- Amends the 2026-12-03 Section 1.9.8 entry: the clinic's `// excerpt:` blocks are now
  verbatim line ranges of the fixed files (decision 2026-12-02, 1.3.14), not unindented
  lines under an "inside ...'s loop" comment.
- Review item 10 (decided by the orchestrator for the author): the two claims without a
  saved run get saved, unshown examples instead of being dropped.
  examples/1.9/shape-no-delete.mts backs "without the `delete`, no line" (1.9.5, 1.9.13
  follow-up 9; `grep -c deoptimiz` prints 0 in ten runs while `--trace-opt` shows both
  functions optimized); examples/1.9/clinic-unsubscribe-let.mts backs "a `let` set to
  `undefined` also frees the data" (1.9.8; `true` in ten runs). This supersedes the
  2026-12-04 1.9.13 note that cited Section 1.9.5's prose and the 2026-12-03 1.9.8 note
  that kept the probe in prose only. Output is not pasted (word ceilings).
- Review item 11: 1.9.7 no longer quotes the machine-specific "71 to 80 times faster";
  it says the bench prints `true` for "at least 10x faster" in every run and that the
  exact ratio varies by machine.

## 2026-12-09 — Chapter 1.10 plan (approved automatically)

Plan: course/plans/chapter-1.10.md. Sections (book/01-javascript-typescript/): 1.10.1
Why this matters, objectives and prerequisites; 1.10.2 Static types, annotations and
inference; 1.10.3 Structural typing, object types and tuples; 1.10.4 Unions,
intersections and narrowing; 1.10.5 Discriminated unions and exhaustiveness checks;
1.10.6 any, unknown, assertions and satisfies; 1.10.7 Function types and overloads;
1.10.8 Branded types: nominal typing by intersection; 1.10.9 Guided lab: branded ids
and the order lifecycle; 1.10.10 Common mistakes and debugging clinic; 1.10.11
Exercises; 1.10.12 Interview questions; 1.10.13 Self-check quiz; 1.10.14 Summary,
cheat sheet and further reading; 1.10.15 Answer Key.

- Default anatomy mapping with seven core sections (15 sections, two more than Chapter
  1.9) because the Part plan gives this chapter ten term rows; one core section per
  topic. No deviation from course/plans/part-01.md. Core ceilings are 480, 480, 460,
  440, 460, 420, 420 (3,160 words) to fit the 6,600 budget; the plan lists the order
  of cuts if a section does not fit (shorten step 9, then step 8, never the broken-code
  step). Total ceiling 6,560.
- Term placement: static type, annotation, inference, widening, literal type and
  `as const` in 1.10.2; structural typing, excess property check, object types,
  `interface` vs `type`, optional/`readonly`, tuples in 1.10.3; unions, intersections,
  narrowing, control-flow analysis in 1.10.4; discriminated unions, `never` and the
  exhaustiveness check in 1.10.5; `any`, `unknown`, `as`, `!`, `satisfies` in 1.10.6;
  function types and overloads in 1.10.7; branded types, `@ts-expect-error` and type
  tests in 1.10.8. Type guards (user-written predicates) and assertion functions stay
  1.12's, named only; generics, `Record`/utility types, `keyof`/`typeof` types stay
  1.11's, glossed inline with forward references (the `satisfies Record<Status,
  string>` examples gloss `Record`).
- Ownership moves: none. Checked 2026-12-09: no Part 02 glossary row defines a 1.10
  term (only "action (reducer sense)" uses the words "discriminated union"; there is
  no row for type guard, narrowing, `never` or structural typing). Section 2.4.7's
  prose definition of "type guard" and Section 2.3.4's two-sentence explanation of the
  `never` check keep their text and meaning. Reference fixes: glossary rows "Result
  type (errors as values)" and "`Object.create`" say "Chapter 1.10" and are changed to
  section numbers by the 1.10.5 and 1.10.6 writers.
- Promises: every "Chapter 1.10" citation found on 2026-12-09 (62 hits in 52 files plus
  two wrapped hits in Section 2.3.4) is mapped to a section in the plan's "Promises"
  table: 1.1.1 box, 1.2.3, 1.3.3, 1.3.8, 1.3.9, 1.3.13, 1.4.2, 1.4.3, 1.4.4, 1.4.5,
  1.4.8 (twice), 1.5.3, 1.5.8, 1.6.5, 1.7.4, 1.7.13, 1.7.14, 1.8.4, 1.9.2, 1.9.3,
  1.9.6, 1.9.7, 1.9.13, acme-orders/src/lib/lru-cache.mts, the matching examples
  files, and Part 02 (2.1.1, 2.1.4, 2.3.1, 2.3.4, 2.3.5, 2.5.1, 2.8.3). For the Part
  01 review: turn each "Chapter 1.10" into the section number named in the table; add
  "(Section 1.10.6)" at the first Part 02 use of `satisfies` (2.2.4, 2.2.6, 2.3.6,
  2.7.8, 2.8.3, 2.8.7, 2.11.6) and of `as unknown as` (2.1.2, 2.8.4); check Section
  1.4.3's claim that tsc types `[]` as `never[]` (the 1.10.5 writer probes
  `reveal([])`).
- Toolchain: compiler output is the heart of the chapter, so (a) every error message
  comes from examples/1.10/broken/ (own tsconfig, as 1.9) and is captured with
  `npx tsc -p examples/1.10/broken | grep -A <n> '<stem>.mts(.*TS<code>' | fold -s
  -w 90`, where `-A n` prints exactly the message's indented explanation lines (the
  writer checks the next line is not part of it); (b) inferred and narrowed types are
  shown with a small tool, examples/1.10/tools/reveal.mts, that uses the compiler API
  of the installed `typescript` package (`ts.createProgram`, `getTypeChecker`,
  `getTypeAtLocation`, `typeToString`; present in typescript.d.ts; not documented on
  typescriptlang.org, so the text cites the package's typings) and prints `line N:
  <expression>: <type>` for each `reveal(expr)` call (prototype run 2026-12-09, same
  output twice); (c) type tests use `// @ts-expect-error`, checked by `npm run
  typecheck` and `npm run typecheck:examples`, while `node --test` runs only the
  run-time part of a test file.
- Exercise starters (lesson of review 1.1, item 10, adapted to type-level exercises):
  every starter in examples/1.10/exercises/ type-checks and runs, so
  `npm run typecheck:examples` stays green; where the flaw is a type that is too loose,
  the reader adds the `@ts-expect-error` lines the exercise names and sees tsc go red
  until the types are tight. Starters: ex-parse-order.mts, ex-refund-state.mts,
  ex-narrowing-bugs/, ex-satisfies-config/ (four; the independent exercises have none).
- Lab: creates acme-orders/src/domain/ids.mts (`TenantId`, `OrderId`, `Sku` brands;
  loose validating constructors, the only `as` assertions of the lab),
  src/orders/order-state.mts (`OrderState`, `OrderEvent`, `Transition`, `transition`,
  `describeState`, a `never` check in each switch) and their tests (with type tests);
  changes order.mts (holds an `OrderState`; `ship` added; `cancel` gains an optional
  reason; branded ids), order-index.mts, order-number.mts, plus the compile-driven
  ripple the Part plan's change list does not name (pricing.mts `PricedLine.sku`,
  import-orders.mts boundary, src/index.mts exports of the three constructors and
  types, bench-pricing.mts, and about a dozen tests; the public export list in
  src/index.test.mts is updated). Prototype 2026-12-09, deleted: ids.mts and
  order-state.mts type-check; `npm test` 194 with a two-test draft (baseline 192);
  branding `Order.id`, `Order.tenantId` and `PricedLine.sku` alone gave 29 errors in 10
  files, and 56 errors in 11 test/bench files once order-index.mts, order-number.mts
  and import-orders.mts followed (none in other source files). A strict id pattern was
  tried and rejected: existing tests use ids with spaces, quotes and a line break (a
  CSV test), and format rules are Chapter 1.12's schema work. Note for the 1.11 plan:
  `Transition` is the concrete Result of Section 1.7.4 and the three brand
  constructors repeat one pattern; Chapter 1.11 replaces them with `Result<T, E>` and
  a `Brand` helper.
- Budget 6,560 prose words (Part plan 6,600): 1.10.1 340, core 3,160, lab 520, clinic
  300, exercises 230, interview 990 (10 questions, 72-78-word answers), quiz 130,
  summary 190, Answer Key 700 (ceiling 770). Section budgets are ceilings.
- Versions (checked 2026-12-09, typescriptlang.org pages "Last updated: Dec 07, 2026",
  nodejs.org/api/typescript.html): TypeScript 6.0.3 pin stands; `strict` defaults to
  true since 6.0; `satisfies` 4.9; narrowing preserved in closures 5.4; inferred type
  predicates 5.5; `erasableSyntaxOnly` 5.8; Node.js type stripping stable since
  v25.2.0 / v24.12.0. One bullet added to course/versions.md "Runtime facts".
- Lessons of the Chapter 1.1-1.9 reviews applied: starters for every fix-or-extend
  exercise; an inline-explanation table covering syntax, compiler codes and jargon
  (including `grep -A n` and each TS code at first use); later-owned terms only with
  the allowed line and a forward reference; solution and lab tests never import demo
  output; quiz and Answer Key cite saved files only; interview answers sized to 1,000
  words; prose lines at most 90 characters and none starting "1. "; shell notation per
  GUIDE.md section 3; every tool or package named exists (typescript, node:test; Zod
  and typescript-eslint named only as forward references, and Zod's `.brand()` only if
  verified on zod.dev); versions facts verified on the day.
- Chapter 1.10 status: planned. Next stays 1.10.1.

## 2026-12-04 — Section 3.1.6 lab: create-next-app 16.4.6 template defaults

- The scaffold generated by `create-next-app@16.4.6` (template `app`, --no-tailwind,
  --no-src-dir, --no-linter) does NOT match the chapter-3.1 plan's toolchain list:
  its `next.config.ts` sets `cacheComponents: true` and `partialPrefetching: true`
  by default, its `package.json` pins React 19.3.0 and TypeScript `^5`, and its root
  layout uses the generated global type `LayoutProps<"/">`.
- Decision: the lab keeps the generated files but pins the course versions
  (React/React-DOM 19.3.1, TypeScript 6.0.3, @types/node 26.6.6, @types/react 19.3.0,
  @types/react-dom 19.3.0) and sets `cacheComponents: false` in
  `acme-orders/web-next/next.config.ts` with `turbopack.root = import.meta.dirname`
  (the repo has two lockfiles, so the inferred root warns). Chapter 3.5 flips
  `cacheComponents` to `true` and teaches the behaviour it changes. Recorded because
  the chapter-3.1 plan (§5 toolchain) assumed the scaffold leaves the feature off.
- The scaffold's `LayoutProps<"/">` global type was replaced with an explicit
  `{ children: ReactNode }` prop so the lab file matches the rest of the chapter's
  examples and type-checks without the generated Next.js type plugin.
- `create-next-app` output pasted in 3.1.6 is real (paths shortened to `...`), and the
  generated `AGENTS.md`, `README.md`, `page.module.css` and sample SVGs were removed;
  `next-env.d.ts` is committed as generated.


## 2026-12-04 — Section 3.1.8 clinic: three plan assumptions corrected by tests

- `app/page.ts` (no `x`) is NOT silently ignored. Next.js 16.4.6 routes a `.ts` page
  when it contains no JSX (verified with a `createElement` page: `/` appears in the
  build table and serves). A `.ts` page containing JSX fails at parse time with
  `Error: Expected ';', got 'ident'`. The clinic therefore does not claim "page.ts is
  not picked up"; it teaches the extension trap and the private-folder trap instead.
- A group layout that renders its own `<html>`/`<body>` alongside the top-level
  `app/layout.tsx` does NOT warn on build. It builds and serves nested documents
  (`<body>...<html lang="en"><body>...`), which is the silent failure the clinic uses.
- A page with no default export fails during `next build` type checking via the
  generated `.next/types/validator.ts`: `Type 'typeof import(".../page")' does not
  satisfy the constraint 'AppPageConfig<"/post/[slug]">'` (TS2344). This replaces the
  plan's "not a Route" wording, which does not occur.
- Fixtures: `examples/3.1/broken/two-roots`, `examples/3.1/broken/missing-default`,
  `examples/3.1/broken/ts-page`.

## 2026-12-09 — Section 1.10.6 (any, unknown, assertions and satisfies)

- The planned one-table comparison of the five forms was left out for the 460-word
  ceiling; each form is defined in the opening paragraphs and shown in a run.
- The plan's "annotation loses which keys exist" wording does not hold for
  `Record<Status, ...>` (all keys stay known). The annotation-versus-`satisfies`
  example uses value types instead (`Width` is `string | number`): the annotation keeps
  `Width`, `satisfies` keeps `number` (reveal output in the section).
- `Object.create(proto)` is shown with reveal (`any`) and the annotated-`row` acceptance
  uses the `JSON.parse` result; the glossary `Object.create` row has no "Chapter 1.10"
  text to change (grep).

2026-12-09 Section 1.10.8 (branded types): `unique symbol` brands and a generic `Brand<T, B>`
helper are not named (word ceiling 420); Zod `.brand()` verified on zod.dev/api and named
with Chapter 1.12. Plan items left out for the ceiling: Array/spread what-ifs and the
`brand-erased.mts` file (the erased facts print from brand.mts). `@ts-ignore` is named
once, with the TypeScript 3.9 release-notes reason (read 2026-12-09).

2026-12-09 Section 1.10.9 (guided lab): API as the chapter plan, with these refinements.
`checked` throws ValidationError for blank, padded or over-64-character text (loose by
design, existing tests use ids such as `A-1 "rush"`). `transition` refuses with the
Section 1.3.8 message form; `place()` keeps its plain `Error` for an empty draft before
calling `#apply`; `cancel` of a cancelled order returns the same state (keeps the first
reason); `Order` gained `state`, `ship(trackingNumber)` and `cancel(reason = "cancelled")`
but `OrderSnapshot` is unchanged. Ripple: 56 errors in 11 files measured again after the
five source modules changed (matches the prototype); fixed by wrapping literals. The
lab's pasted `shipped` and ripple errors are stage outputs (not reproducible from the
finished tree) and the text says so. `npm test`: 206 (192 + 14: ids 5, order-state 6,
order 3).

2026-12-09 Section 1.10.15 (answer key): solutions live in examples/1.10/solutions/ (one
`.mts` module without demo output plus a `.test.mts` per exercise; Challenges 1-2 in
folders). Red results for starters and the union-overload probe live in
examples/1.10/solutions/broken/ (own tsconfig; excluded from `npm run typecheck:examples`
by the new `"*/solutions/broken/**"` entry in examples/tsconfig.json, as for quiz/broken).
Test runs are pasted with `sed` removing durations; every command run twice, identical.

## 2026-12-09 — Chapter 1.10 review resolutions

Decided by the orchestrator for the author (reviews/chapter-1.10.md, "Resolved").

- A: the 1.10.9 mid-lab outputs (step 4's two errors, step 6's 56 errors) stay as they
  are. Step 6 gains a recipe, verified 2026-12-09 in a scratch clone of the finished tree
  (56 errors in the same 11 files, first four lines identical): from `acme-orders/`,
  `git checkout 10e2a42~1 -- ':(glob)src/**/*.test.mts' src/perf/bench-pricing.mts`
  (10e2a42 is the lab commit; the text says it is for a scratch copy, not the reader's
  tree). 1.10.9 prose trimmed by 27 words to stay at 517 (ceiling 520).
- B: each first-use error code gets a one-line explanation as a trailing comment on the
  error line of its example (comments do not count as prose; output unchanged, columns
  re-checked by running tsc): TS2322 (let-literal.mts), TS2345 (widening-object.mts),
  TS7006 (implicit-any.mts), TS7034/TS7005 (empty-array.mts), TS18048
  (narrowing-closure.mts), TS18047 (typeof-object-null.mts). No ceiling was raised.
- C: the 1.4.5/1.4.8 promise ("a computed string needs a type assertion") is kept in
  Section 1.10.8 with examples/1.10/computed-string.mts and its broken twin (tsc TS2769
  without the assertion, `1.05` with it); 1.10.8 prose 419 (ceiling 420). The 1.9.x lines
  that expected the `gc` check of Section 1.9.2 as the narrowing example are not edited
  (Chapter 1.9 untouched); cross-Part list item for the Part 01 review: in Chapter 1.9,
  where text says "inside the if TypeScript knows" and the plan expected the Section
  1.9.2 `gc` example, either point to Section 1.10.4's examples or rewrite the 1.10.4
  citation.
- Other review fixes (1-11) applied as listed in the review file: reveal line numbers
  (1.10.2), line wraps (1.10.4), Object Types citation and saved probe
  examples/1.10/readonly-compat.mts (1.10.3; arrays are TS4104), no postfix `!` in
  function-types.mts and a `this` parameter added there (1.10.7; probed with node and
  tsc), the four `###` subsections of 1.10.7, glosses for Enums, generics and
  declaration files, the `tsc` flags in 1.10.15, any-unknown.mts cited in quiz answer 2,
  "stable `createProgram` API" (1.10.2), and the glossary rows `strict`/`strictNullChecks`,
  `index signature` and `reveal`.

## 2026-12-09 — Chapter 1.11 plan (approved automatically)

Plan: course/plans/chapter-1.11.md. Sections (book/01-javascript-typescript/): 1.11.1
Why this matters, objectives and prerequisites; 1.11.2 Generic functions: type
parameters and inference; 1.11.3 Constraints, defaults and generic types; 1.11.4 keyof,
typeof and indexed access types; 1.11.5 Conditional types, infer and the
type-extraction utilities; 1.11.6 Mapped types and the object utility types; 1.11.7
Template literal and recursive types; 1.11.8 Variance, const type parameters and
NoInfer; 1.11.9 Guided lab: Result, a typed event bus and generic utilities; 1.11.10
Common mistakes and debugging clinic; 1.11.11 Exercises; 1.11.12 Interview questions;
1.11.13 Self-check quiz; 1.11.14 Summary, cheat sheet and further reading; 1.11.15
Answer Key.

- Default anatomy mapping with seven core sections (15 sections, as Chapter 1.10), one
  per topic. No deviation from course/plans/part-01.md. Core ceilings 470, 450, 430,
  470, 460, 430, 400 (3,110 words); total ceiling 6,520 (Part plan 6,600). Order by
  dependency: conditional types and `infer` (1.11.5) come before mapped types (1.11.6)
  because `Omit` is `Pick` plus `Exclude` and key filtering uses a conditional; this
  swaps the sequence of two rows of part-01.md section 3 and changes no ownership. Cut
  order if a section does not fit: shorten step 9, then step 8, then the second
  what-if; never the broken-code step.
- Term placement: generic, type parameter and type-argument inference in 1.11.2;
  constraint and default type argument in 1.11.3; `keyof`, `typeof` (type operator) and
  indexed access in 1.11.4; conditional type, `infer`, distributive conditional types and
  the utilities `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`,
  `Awaited` in 1.11.5; mapped types and `Partial`, `Required`, `Readonly`, `Pick`, `Omit`,
  `Record` in 1.11.6; template literal and recursive types in 1.11.7; variance, `const`
  type parameters and `NoInfer` in 1.11.8.
- Ownership moves: none. Checked 2026-12-09: no Part 02 glossary row defines a 1.11 term
  (no row for generic, type parameter, utility type, `keyof`, mapped or conditional type,
  `Awaited`, `ReturnType`, `Omit` or `Record`; "higher-order component (HOC)" and "render
  props (render prop)" only use `Omit`, `ComponentType<P>` and "generic components").
  Part 02 text is unchanged. Reference fixes for the Part 01 review: glossary rows
  "Result type (errors as values)" and "LRU cache (bounded cache)" and "function
  composition (`pipe`)" gain section numbers (the lab writer does it); Part 02
  chapter-level citations become section numbers: 2.4.6 line 87 (1.11.2), 2.5.5 line 249
  (1.11.3), 2.5.6 lines 49 (1.11.2) and 118 (1.11.6), 2.3.12 line 314 and 2.3.8 line 33
  (1.11.3), 2.3.4 lines 286-312 (TS2558 "Expected 2 type arguments", 1.11.3); the
  prerequisite lists 2.4.1, 2.5.1 and 2.6.1 keep the chapter number; add "(Section
  1.11.x)" at the first Part 02 use of `ReturnType<typeof ...>` (2.9.4-2.9.7, 2.10.4,
  2.10.8, 2.6.13; Section 1.11.5), `Parameters<typeof ...>` (2.4.13; 1.11.5), `Partial`,
  `Pick`, `Omit`, `Record` and `Partial<Record<keyof Values, string>>` (2.8.3, 2.11.3,
  2.10.4, 2.10.8, 2.9.13, 2.6.6; 1.11.6) and `ComponentProps<"a">` (2.1.4, 2.4.4,
  2.11.7, 2.11.8; named in 1.11.5's trade-offs). Chapter 1 text citing "Chapter 1.11":
  1.2.6, 1.2.8, 1.2.14, 1.3.3, 1.3.7, 1.3.8, 1.3.14, 1.4.5, 1.4.8, 1.5.7, 1.6.3, 1.6.7,
  1.6.8, 1.7.4, 1.7.8, 1.9.3, 1.9.4, 1.9.7, 1.10.1, 1.10.4, 1.10.6, 1.10.7, 1.10.9,
  1.10.14, the acme-orders/src comments and the examples comments: each is mapped to a
  section in the plan's "Promises" table (the Part 01 review turns the chapter numbers
  into section numbers).
- Promises worth naming: the generic `pipe` (1.2.6: 1.11.2 shows inference through two
  steps, the lab ships three overloads plus a rest fallback); the generic `retry`
  (1.7.6, noted 2026-12-02); `Result<T, E>` (1.7.4, 1.10.5: 1.11.3 and the lab);
  `mapWithLimit` and the LRU cache (1.6.x, 1.9.3: the lab); `Proxy<T>` (1.3.8: 1.11.3
  constraint `extends object` and 1.11.8 variance of `ProxyHandler`); `Record<Status,
  string>` lookups (1.10.4/1.10.6/1.10.14: 1.11.6); `ReturnType`/`Parameters` (Part 02
  and 1.10.7: 1.11.5); `Promise<T>`, `Map<K, V>`, `WeakMap<K, V>`, `Generator<...>`
  readings (1.11.2); the "string pattern type" of `Intl.NumberFormat.format` (1.4.5,
  1.4.8, 1.10.8: it is `StringNumericLiteral`, a template literal type, lib.es2023.intl
  .d.ts line 54; 1.11.7); a `Brand` helper and `Transition` as `Result` (1.10 review and
  plan: the lab); `OrderStatus` derived from `OrderState` (1.10.9: 1.11.4 and the lab);
  the typed event bus notifying `OrderIndex` (1.5.7: `keepIndexFresh`).
- Lab additions beyond the Part plan's change list (additive; existing tests unchanged
  except the two noted), decided in automatic mode: retry.mts (`retry<T>`, the 1.7
  note), pipe.mts and pricing.mts (generic `pipe`, `Step<In, Out = In>`, `AmountStep`
  moves to pricing.mts), ids.mts (`Brand`, one `as` in `makeId`), order-state.mts
  (`Transition` is `Result<OrderState, ValidationError>`; order-state.test.mts uses
  `.value`), order.mts (`OrderStatus = OrderState["status"]`), import-orders.mts
  (`ImportError extends AppError<"IMPORT_STOPPED">`), lru-cache.test.mts and
  bench-pricing.mts (explicit type arguments on `new LruCache<string, PriceList>(...)`),
  src/index.mts and index.test.mts (exports). `PriceList` stays in lru-cache.mts (the
  2026-12-03 note proposed moving it; no teaching value). The bus constrains
  `Events extends object`, not `Record<string, unknown>` (an interface fails the latter:
  TS2344, probe). Prototype 2026-12-09, reverted: `npx tsc` clean, `npm test` 206 pass,
  `npm run typecheck` pass; `new LruCache(2)` fails to infer K and V (type arguments
  needed), a `pipe(...spread)` call fails against overloads alone (TS2556), so the rest
  overload exists. Tests planned: about 22 new (206 -> about 228).
- Toolchain: examples/1.11/tools/reveal.mts copies the 1.10 tool and adds the
  `InTypeAlias` format flag (expands one alias level; `Partial<O>` otherwise prints its
  name) and `revealType<T>()` calls (type arguments, `getTypeFromTypeNode`); both
  prototype-verified; the API names are in typescript.d.ts. Errors from
  examples/1.11/broken/ with `grep -A n` as in 1.10. An `Equal<A, B>` helper (mutual
  `extends` in tuples) is used for type tests. Exercise starters that do not compile live
  in examples/1.11/exercises/broken/<name>/ with their own tsconfig.json, and examples/
  tsconfig.json gains the exclude entry `"*/exercises/broken/**"` (written by the
  1.11.11 writer; probed 2026-12-09: the root check ignores such a folder with the entry
  and fails without it). Starters that only type-check too loosely stay in
  examples/1.11/exercises/ and the solutions' type tests turn red or green, as 1.10.
- Probed facts the plan relies on (TypeScript 6.0.3, 2026-12-09; the writers re-run
  each): `first([])` is `undefined`; `Omit` on a union collapses it to the common keys;
  `IsString<string | number>` is `boolean`, `IsString<never>` is `never`; `Count<999>`
  compiles and `Count<1000>` is TS2589; method syntax is bivariant so `out T` with
  `put(value: T)` is not flagged, `put: (value: T) => void` is TS2636; `Dog[]` is
  accepted as `Animal[]`; `emit` with a union-typed event name does not check the
  pairing; Node.js 26.14.0 runs all generic, variance and type-level syntax by erasing
  it. Pages read: Handbook Generics, Keyof, Typeof, Indexed Access, Conditional, Mapped,
  Template Literal, Utility Types, Functions (guidelines), release notes 4.1, 4.5, 4.7,
  4.9, 5.0, 5.4, 6.0 (all HTTP 200, "Last updated: Dec 07, 2026").
- Exercise starters (lesson of reviews 1.1-1.10): ex-pluck.mts, ex-result-helpers.mts,
  ex-route-table.mts (type-check and run), exercises/broken/ex-deep-types/ (compile
  errors); the two independent exercises have none.
- Budget 6,520 prose words (Part plan 6,600): 1.11.1 330, core 3,110, lab 540, clinic
  300, exercises 230, interview 990 (10 questions, 72-78-word answers), quiz 130,
  summary 190, Answer Key 700 (ceiling 770). Section budgets are ceilings.

## 2026-12-09: Section 1.11.2 (generic functions)

- `new Map()` with nothing to infer from is `Map<any, any>` on TypeScript 6.0.3 (reveal),
  not `unknown` as the chapter plan guessed; Section 1.11.2 shows `any`. `first([])` has
  `T = never` (probed). Both are in the section's text and outputs.
- The 1.3.8 `new Proxy<OrderSnapshot>` promise gets a one-clause pick-up in 1.11.2 (explicit
  type argument); its constraint (`T extends object`) stays in 1.11.3 as the plan maps it.
- examples/1.11/ created: tools/reveal.mts (adds `revealType<T>()` and
  `TypeFormatFlags.InTypeAlias`), broken/tsconfig.json, generic-basics.mts,
  builtin-generics.mts, pipe-infer.mts, broken/pair.mts, broken/explicit-arg.mts.
  Glossary: generic, type-argument inference, contextual typing (one row each).

## 2026-12-09 Section 1.11.3 written

- Word ceiling 450 left no room for the `withHistory` what-if (Section 2.3.12 promise);
  it stays for the exercises and the Answer Key, as the plan allows.
- The Thenable what-if is kept (examples/1.11/thenable.mts, `then<U>` matching
  `PromiseLike<T>`; awaits to `number`). The `Proxy` constraint promise of Section
  1.3.8 is kept here; the `ProxyHandler<object>` variance question stays in 1.11.8.
- examples/1.11/ gained constraints.mts, result.mts, thenable.mts and broken/
  constraint.mts, unconstrained.mts, arity.mts, proxy.mts.

## 2026-12-09 Section 1.11.4 written

- `typeof load("a")` gives TS1005 only on TypeScript 6.0.3 (the plan expected TS1005 and
  TS1109). A syntax error stops type errors in that program (probed), so the file sits in
  broken/syntax/ and is run with `--ignoreConfig --strict`.
- `keyof` of a type alias prints as the alias (`keyof Row`), so that reveal was dropped;
  `keyof Record<string, number>` is `string` (probed). `isErrorCode` was not written: a
  type predicate belongs to Chapter 1.12.
- examples/1.11/ gained keyof-typeof.mts, order-status.mts, broken/get-bad-key.mts,
  keyof-missing.mts, syntax/typeof-call.mts.

## 2026-12-09 Section 1.11.5 written

- The plan's `logged<F>` wrapper was dropped: calling `f(...args)` inside it needed an
  `as` assertion (the plan allows `as` only in the lab's `makeId`) and the section is at
  its word ceiling. `Parameters` is shown with a saved argument list instead
  (derive-from-function.mts). The instantiation expression is not named.
- Probed on TypeScript 6.0.3: `ReturnType` of an overloaded function is the last
  signature (equal.mts, `Equal` is true); `IsString<never>` is `never`; `NonNullable<string
  | null | undefined>` prints `string`. TS2590 was not probed: it concerns union size
  and belongs to 1.11.7 if shown at all. `ComponentProps` in @types/react uses `infer
  Props` (grep), so the section says so.
- `Equal<A, B>` is defined in Section 1.11.5 (examples/1.11/equal.mts); 1.11.6 onward
  uses it. examples/1.11/ gained conditional.mts, derive-from-function.mts, equal.mts,
  broken/exclude-arg.mts, broken/equal-mismatch.mts.

## 2026-12-09 Section 1.11.6 (mapped types and object utility types)

- Written at 439 prose words (ceiling 460). Dropped from the plan to fit the ceiling:
  the TS2353 extra-key line and a `readonly` write error (both already shown in 1.10.3).
  The `Opt`/`Req`/`RO` equals-the-built-in claims are `Equal` lines in mapped.mts rather
  than printed `Partial`/`Required`/`Readonly` reveals. examples/1.11/ gained mapped.mts,
  order-types.mts, omit-union.mts, broken/mapped-key.mts and broken/pick-missing.mts.
- `readonly-write` probe (TS2540) was run and deleted; not cited.

## 2026-12-09 Section 1.11.7 (template literal and recursive types)

- Written at 421 prose words (ceiling 430). Dropped to fit: the TS2590 what-if (probed:
  a template of seven 0-9 blanks, ten million members, prints TS2590 "Expression
  produces a union type that is too complex to represent"; no limit number is claimed),
  the Map half of the `DeepReadonly` what-if (probed in a scratch file: `get` is also
  TS2349) and `Getters` prose. examples/1.11/ gained template.mts, recursive.mts,
  broken/event-name.mts, broken/json-undefined.mts, broken/deep-readonly.mts and
  broken/deep.mts.
- Probes that agreed with the plan: `Count<999>` compiles and `Count<1000>` is TS2589 on
  6.0.3; `Paths`, `Split`, `Getters` and the six-member union printed as planned.
  New: the `EventName` union prints as `"order.placed" | "order.draft" | "order.shipped"`
  (the compiler's order, not the source order); `DeepReadonly` over `Date` leaves
  `getTime` uncallable (TS2349 with one indented line).

## 2026-12-09: Section 1.11.8 (variance, const type parameters, NoInfer)

- Plan guesses corrected by probes on 6.0.3: (1) `ProxyHandler<object>` is accepted
  both ways against `ProxyHandler<Animal>` because its traps are methods (bivariant);
  the text explains it with method bivariance, not `in`. (2) The lab's
  `unwrapOr<T, E>(result: Result<T, E>, fallback: NoInfer<T>)` rejects
  `unwrapOr(failed, "none")` even without `NoInfer` (`T` is fixed by `result`), so
  1.11.8 demonstrates `NoInfer` with `setStatus(allowed: readonly T[], status:
  NoInfer<T>)`; the lab writer may add `NoInfer` to `unwrapOr` as documentation only and
  must not claim it changes the result. (3) A `const` of union type is narrowed on
  assignment, so examples take `Result` as a parameter. (4) `<const T extends string[]>`
  with `["a", "b"]` is `["a", "b"]` on 6.0.3, not `string[]` as in the 5.0 notes.
- An `in T` annotation makes method syntax strict (broken/variance-assign.mts TS2322).
- route-table.mts is not written; `routes` lives in const-param.mts. The Challenge 2
  exercise writer starts from a loose `routes` there.

## 2026-12-09: Section 1.11.9 (lab: Result, a typed event bus and generic utilities)

- `unwrapOr` keeps `fallback: NoInfer<T>` and the type test uses a literal union
  (`Result<"draft" | "placed", string>` with fallback `"shipped"`): there `NoInfer`
  matters (removing it makes the `@ts-expect-error` unused, TS2578, probed), unlike the
  `"none"` for a `Result<number>` case of the 1.11.8 note, which fails either way.
- Plan prototype followed: `PriceList` stays in lru-cache.mts; `AmountStep` is
  `Step<number>` in pricing.mts; `pipe` has three overloads plus a rest form;
  `makeId` holds the only `as`. New tests: 25 (the plan said about 22). `index.mts`
  exports the values `ok`, `err`, `createOrderEvents`; `build:core` and the CommonJS
  consumer test pass.
- The ripple recipe uses the parent commit 437a5a3 (the 1.11.8 commit) and four files.
- `announce` emits under a computed name; clinic item 3 (1.11.10) must show that a
  mismatched payload compiles there. The scratch-test command of Step 4 (`sed` deleting
  the `@ts-expect-error` lines) is reproducible from the finished tree.
- Glossary rows "Result type", "LRU cache" and "function composition" now point to
  Sections 1.11.3 and 1.11.9; no new terms.

## 2026-12-09: Section 1.11.11 exercise starters

- Guided 1, Guided 2 and Challenge 2 starters are folders with a print-free module and a
  `*-demo.mts`, so a solution test never imports a module that prints (decision
  2026-12-02). Challenge 2 pairs `defineRoutes` (`const` type parameter) with a new
  `menu(names, active)` for `NoInfer`: probing showed `name: keyof R` plus a default of the
  same type rejects a typo even without `NoInfer`, whereas a list of names plus a default
  of the element type needs it. `examples/tsconfig.json` excludes `*/exercises/broken/**`.
- Solutions were throwaway; their sources and real outputs are in the chapter plan
  ("Notes by the 1.11.11 writer") for the 1.11.15 writer to re-create and keep.

## 2026-12-09 — Section 1.11.15 (Answer Key)

- Solutions live in examples/1.11/solutions/; red results against starters are in
  examples/1.11/solutions/broken/<name>/ (own tsconfig.json, excluded from the root check
  by `*/solutions/broken/**`). Independent exercises have no starter, so only a green run
  is shown. `routes-loose/` keeps the only NoInfer claim (run: without it the `"hme"`
  typo compiles).
- The answer-key page is generated from a template that runs each command, so every
  pasted output is a real run.

## 2026-12-09 — Chapter 1.11 review resolutions

- A (author delegated to the orchestrator): TS2590 is shown as a fourth case in Section
  1.11.10, from examples/1.11/broken/union-too-big.mts (five digit unions, 100,000
  members), real `tsc -p examples/1.11/broken` output pasted with a reproducible grep. It
  stays outside `npm run typecheck:examples`. 1.11.10 is 296 of 300 words; no ceiling
  change.
- B: Section 1.11.4 says `keyof { [k: string]: number }` is `string | number` (numeric
  keys), unlike `keyof Record<string, number>`; backed by line 35 of keyof-typeof.mts
  (reveal run). 1.11.4 is 368 of 430 words.
- C: the 1.11.8 `::: version` callout keeps the observed 6.0.3 result (`["a", "b"]`)
  against the 5.0 notes (`string[]`) and states only that no release note naming the
  change was found.
- Clarification of the "Section 1.11.8" note (2) above (appended, not a rewrite):
  `unwrapOr` rejecting a fallback outside the result's type holds for `Result<number>`
  with fallback `"none"` (TS2345 with plain `T` and with `NoInfer<T>`). For
  `Result<"draft" | "placed", string>` with fallback `"shipped"`, plain `T` compiles
  (`T` widens) and `NoInfer<T>` gives TS2345, so the literal-union case needs `NoInfer`.

## 2026-12-09 — Chapter 1.12 plan (approved automatically)

Plan: course/plans/chapter-1.12.md. Sections (book/01-javascript-typescript/): 1.12.1
Why this matters, objectives and prerequisites; 1.12.2 tsconfig and the strict family;
1.12.3 Modules, target and lib; 1.12.4 Type stripping, erasable syntax and isolated
modules; 1.12.5 Declaration files and DefinitelyTyped; 1.12.6 Declaration emit and
isolatedDeclarations; 1.12.7 Trust boundaries, type guards and assertion functions;
1.12.8 Runtime validation with Zod schemas; 1.12.9 Guided lab: validated order input, a
legacy tax module and declaration emit; 1.12.10 Common mistakes and debugging clinic;
1.12.11 Exercises; 1.12.12 Interview questions; 1.12.13 Self-check quiz; 1.12.14
Summary, cheat sheet and further reading; 1.12.15 Answer Key.

- Default anatomy mapping with seven core sections (15 sections, as Chapters 1.10 and
  1.11). No deviation from course/plans/part-01.md. Core ceilings 430, 420, 410, 440,
  380, 450, 530 (3,060 words); total ceiling 6,490 (Part plan 6,600). Cut order if a
  section does not fit: shorten step 9, then step 8, then the second what-if; never the
  broken-code step; in 1.12.8 the `.brand()` and `discriminatedUnion` what-ifs go to one
  sentence first.
- Term placement: tsconfig, strict family, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes` in 1.12.2; `module`/`moduleResolution` and `target`/`lib`
  in 1.12.3; type stripping, `erasableSyntaxOnly`, `verbatimModuleSyntax`,
  `isolatedModules` (and `paths`) in 1.12.4; declaration files, `declare module`,
  `declare global`, module augmentation, DefinitelyTyped, `skipLibCheck`, `types` in
  1.12.5; declaration emit and `isolatedDeclarations` in 1.12.6; type guard (type
  predicate), assertion function, trust boundary, runtime validation and "parse, don't
  validate" in 1.12.7 (hand-written checks before the library, so the schema section
  starts from the limit of guards); schema and Zod in 1.12.8. The Part plan's one row
  "tsconfig" is split across 1.12.2-1.12.4; ownership is unchanged.
- Ownership moves: the glossary row "schema" (2.8.6) moves to 1.12.8 with its meaning
  kept and "(refresher: Section 2.8.6)" appended (Part plan section 3, decision
  2026-11-26); Part 02 text unchanged. "Standard Schema", "issue (Zod)" and "schema
  validation in forms" stay with 2.8.6 and are cited; the row "coercion" (2.8.6) is
  renamed "coercion (schema sense)" by the Part 01 review (Part plan). The row "type
  guard" (1.10.4) gains the section 1.12.7 (the 1.12.7 writer).
- Reference fixes for the Part 01 review (the Part 01 review turns each chapter-level
  "Chapter 1.12" citation into the section number): 1.1.1:54 and 1.1.8:102 (1.12.4);
  1.2.3:254 (1.12.2); 1.3.3:279 (1.12.8); 1.3.5:183 (1.12.4); 1.3.8:386,
  run-plugin.test.mts:30, 1.4.5:126, examples/1.4/money-round.mts:35 (1.12.2); 1.4.2:188
  (1.12.7); 1.4.3:306 (1.12.8); 1.4.5:346 (1.12.8); 1.4.7:305 (1.12.8); 1.5.1:10,
  1.5.7:378, 1.6.1:10, 1.7.8:117 (1.12.3); 1.6.8:524 (1.12.9); 1.7.2:251 (1.12.7);
  1.7.4:55 (1.12.7); 1.8.5:86 and examples/1.8/cjs/esm-imports-cjs.mts:7 (1.12.5);
  1.8.6:137 (1.12.6), :173 (1.12.4), :281 (1.12.3); 1.8.8:261 (1.12.2), :376 (1.12.9);
  1.10.1:23, 1.10.2:193 (1.12.4) and :198, 1.10.3:209, 1.10.4:32 (1.12.7), 1.10.5:154,
  1.10.6:110, 1.10.8:13, :20, :138 (1.12.8), 1.10.9:16, :25, :346 (1.12.9), 1.10.12:98,
  1.10.15:29 (1.12.7/1.12.8); 1.11.1:29, 1.11.3:229, 1.11.6:139 and :222, 1.11.7:184,
  1.11.14 comment, 1.11.15:67 (1.12.7/1.12.8). Part 02: 2.4.1:47-48, 2.6.1:46-47,
  2.8.1:49-50, 2.8.6:45 (1.12.8); 2.4.6:258, 2.4.7:168, 2.6.3:371, 2.6.7:439 (1.12.7).
  Glossary rows citing Chapter 1.12 (interop, module resolution, package.json
  `exports`, prototype pollution, TS `private`...) get section numbers.
- Lab (probed 2026-12-09, prototype deleted): Zod 4.6.7 is already a dependency of
  acme-orders and the root, so no install and no lockfile change. The schema
  (`order-input.mts`) types the supplier row with `z.infer`; `FeedPage.orders` becomes
  `readonly unknown[]` so the single compile error is in import-orders.mts; the legacy
  `.mjs` + `.d.mts` gets a consumer (`regional-tax.mts`) beyond the Part plan's file
  list; `tsconfig.json` gains `isolatedModules` and `noFallthroughCasesInSwitch` only
  (zero errors in all four type-check projects), because `exactOptionalPropertyTypes`
  (5 errors in web), `noImplicitOverride` (3 + 3), `noImplicitReturns` (3 in React
  examples) and `noPropertyAccessFromIndexSignature` (28 in web) would need changes under
  web/ or in Part 02 examples, which Part 01 must not touch; they are measured and
  taught instead. `isolatedDeclarations` is not enabled in tsconfig.build.json (3
  TS9010 in ids.mts and 2 in order-input.mts: Zod schema constants conflict with it);
  the errors are shown in 1.12.6 and the clinic. `build:core` marks `zod` external (the
  1.8 note): 15.77 kB without Zod, 182.19 kB bundled, 16.62 kB external.
- Toolchain findings (probes 2026-12-09): `tsc --showConfig` prints only set options, so
  TypeScript 6.0 defaults are proved by effect; `tsc --init` on 6.0.3 writes a starter
  stricter than the defaults (`module: nodenext`, `target: esnext`, `types: []`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `isolatedModules`,
  `skipLibCheck`...); `--experimental-transform-types` was removed in Node.js 26.0.0
  (nodejs.org/api/typescript.html); declaration emit keeps import specifiers verbatim
  (`.mts`, `#lib/...`), so emitted files from this repository resolve only here;
  `rewriteRelativeImportExtensions` does not rewrite them and reports TS2877 for `#`
  imports; Zod schema constants referenced by an exported `z.infer` type fail
  `isolatedDeclarations` even when not exported. github.com and lexi-lambda.github.io are
  blocked in the planning session: DefinitelyTyped is cited through the Handbook page
  and "Parse, don't validate" by title and author unless the writer can fetch it.
- Lessons of the Chapter 1.1-1.11 reviews applied: starters under
  examples/1.12/exercises/ (three compile-error folders under exercises/broken/, three
  loose or new-code files); config folders under examples/1.12/configs/ excluded by a
  new `*/configs/**` entry (the 1.12.2 writer adds it); an inline-explanation table that
  includes every option name, jargon word and TS error code; every compiler error from a
  real `tsc` run on 6.0.3 with a reproducible command; every Zod claim from a real run on
  4.6.7 and read on zod.dev the same day; writers leave 10-20 words under each ceiling;
  interview answers 72-78 words; prose lines at most 90 characters; test files never
  import demo modules; quiz and Answer Key cite saved files only.

## 2026-12-10: Section 1.12.2 (tsconfig and the strict family)

- `*/configs/**` added to the `exclude` of examples/tsconfig.json. The folder
  examples/1.12/configs/strict-family/ fails on purpose (eight strict-family errors,
  one per flag, incl. `strictBuiltinIteratorReturn`: `step.value` of a finished
  iterator result is `undefined`, TS2322); it has no `strict` line, so the 6.0 default is
  proved by effect. Code-to-flag mapping lives in code comments, the table in the text
  names flag and what it stops.
- Dropped to meet the 430-word ceiling: TS5112 and `--ignoreConfig`, TS18003 (`include`
  matching nothing), the `tsc --init` demo and a per-line tour of acme-orders/tsconfig.json.
  1.12.3 or a later section may pick up TS5112/`--ignoreConfig` (1.12.3 uses
  `--ignoreConfig` for the target emit and must gloss it there).
- `grep -c` is glossed in 1.12.2 (first use), not in 1.12.9. Mistake chosen: a project
  outside `include` (web beside acme-orders/tsconfig.json), diagnosed with `--listFilesOnly
  | grep -c`; the `@ts-nocheck` mistake was not used.
- `exactOptionalPropertyTypes` re-measured on the finished tree: acme-orders 0, web 5
  (TS2379 x4 in web/src/api/client.ts, TS2375 x1 in catalog/ProductList.tsx).
  `noImplicitOverride` is not taught in 1.12.2.

## 2026-12-10, Section 1.12.3

- `--ignoreConfig` and TS5112 were cut from 1.12.2, so 1.12.3 glosses them at first use.
- TS5097 and the `.ts`-without-`"type": "module"` what-if were left out (word ceiling);
  `paths` stays with 1.12.4 (plan map). The default `moduleResolution` is shown by
  effect (configs/default accepts the extensionless import), not by name.

## 2026-12-10 Section 1.12.5

- `export =` is taught only in a `.d.cts` (run); `import x = require()`, the `declare
  module "x"` shorthand and the package.json `exports` `types` condition are left out
  (not run here; 1.12.6 owns the last).

## 2026-12-10 Section 1.12.7

- Alexis King's essay page (lexi-lambda.github.io) is blocked in this environment (HTTP
  403): named by title and author, no link, with a clause saying it was not verified.
- What-if (c) and (d) of the plan: only (d) kept as one sentence (no run needed).

## 2026-12-10 Section 1.12.8

- The glossary row "schema" moved from 2.8.6 to 1.12.8 with its meaning kept and
  "(refresher: Section 2.8.6)" appended; the text of Section 2.8.6 is unchanged. Rows
  "Standard Schema", "issue (Zod)" and "schema validation in forms" stay at 2.8.6.
- Part 01 review reference fixes (turn chapter citations into sections): "Chapter 1.12"
  in 1.10.8 (`.brand()`: Section 1.12.8), 1.10.9 and acme-orders/src/domain/ids.mts
  (format rules: Sections 1.12.8-1.12.9), 1.4.3 (`z.coerce.number()` and validation:
  Section 1.12.8), 1.4.2 and 1.6.8 (`typeof` checks, validation: Section 1.12.7), 1.7.4
  (parse, don't validate: Section 1.12.7), 1.10.6 (supplier row: Sections 1.12.7 and
  1.12.8); Part 02 text keeps "Chapter 1.12". Rename "coercion" (2.8.6) to "coercion
  (schema sense)" with a pointer to "type coercion (JavaScript sense)" (1.4.3).
- `z.prettifyError` prints non-ASCII marks, so it is not shown; `__proto__` and
  `.optional()` what-ifs and `z.iso.date()` were dropped for the 530-word ceiling.

## 2026-12-10: Section 1.12.9 lab

- `FeedPage.orders` and `createSupplierFeed` take `readonly unknown[]` (public API
  change); the mid-lab recipe rewinds only import-orders.mts to the pre-lab commit
  a57c1d8. Options added: `isolatedModules`, `noFallthroughCasesInSwitch` (TS7029,
  read on typescriptlang.org 2026-12-10). Measured: exactOptionalPropertyTypes 5 in
  web, noImplicitOverride 3 in src and 3 in web, noPropertyAccessFromIndexSignature 28
  in web; isolatedDeclarations 5 (TS9010). 22 new tests (plan said about 18).

## 2026-12-10 Section 1.12.15 answer key

- Solutions live in examples/1.12/solutions/ (folders for module groups, file pairs for
  the two new-code exercises); the only kept red capture is
  solutions/broken/parse-dont-validate/ (starter plus the solution test, own
  tsconfig.json). The compile-error starters (Guided 1, Guided 2, Challenge 1) show
  their own `tsc -p examples/1.12/exercises/broken/<name>` output, listed with
  `grep -oE` (file, position, code) to keep the key short.
- The appended-enum follow-up of Guided 1 is shown from the saved
  examples/1.12/broken/enum.mts, not from a throwaway edit of the solution.
- The TS2835 follow-up of Guided 2 is cited to the nodenext config of Section 1.12.3
  (no new file); the plan note's throwaway probe is not pasted.

## 2026-12-10 Chapter 1.12 review resolutions

- 1.12.2: the `noUncheckedIndexedAccess false` count is filtered to `unchecked.mts(`
  (prints 0), because the folder holds nine unrelated errors; example files unchanged.
- 1.12.15 Guided 2: reworded, not extended with a new test. A too-narrow card
  (`number` for `number | undefined`) passes `tsc` and the test; only a reader
  comparing card and code catches it.
- 1.12.6: the full `--traceResolution` output (two lines, incl. `dist/helper.d.mts`) is
  pasted; a "Performance, security and testing" subsection was added and
  `z.ZodType<Line>` glossed inline (372 words, ceiling 380).
- 1.12.3: `allowImportingTsExtensions` is allowed only with `noEmit` or
  `emitDeclarationOnly`.
- GUIDE.md and the 1.12.9 lab: `npm --prefix web-next ci` is part of setup, because
  `npm run typecheck` in acme-orders also checks web-next (fixes every lab since 1.11).
- 1.12.8 and glossary row 302: "refresher: Section 2.8.6" became a forward reference
  ("Section 2.8.6 returns to this").
- Quiz answer 6 cites Section 1.12.4 for `paths`; 1.12.2 include wording matches the real
  tsconfig; prose lines over 90 characters were re-wrapped.

## 2026-12-10 Part 01 review

- Decided in fully automatic mode (author delegated decisions); findings in
  reviews/part-01.md. No ownership moves: the Part plan's contested items stand (side
  effect 1.2.5, bundle and chunk 1.8.7, schema 1.12.8, type guard 1.10.4 + 1.12.7).
- Cross-Part items resolved: the Chapter 1.9 narrowing citations ("inside the if
  TypeScript knows") point to Section 1.10.4 (the `gc` example of 1.9.2 stays);
  2.7.6 and 2.1.7 point to Sections 1.8.7 and 1.8.4; 2.1.6 to 1.2.5; 2.8.6 to 1.12.8;
  glossary row "coercion" renamed "coercion (schema sense)" with a pointer to 1.4.3;
  the 1.3.8 listing and acme-orders/src/orders/order.mts say plain errors are wrapped
  in coded error classes at the import boundary (Section 1.7.8); read-only-view.mts
  cites Section 1.9.4.
- Chapter-level "Chapter 1.11"/"Chapter 1.12" citations in Part 01 (book, examples
  comments, acme-orders comments, glossary) and in Part 02 (2.3.12, 2.4.1, 2.4.6, 2.4.7,
  2.5.5, 2.5.6, 2.6.1, 2.6.3, 2.6.7, 2.8.1 and examples/2.3/solutions/ex-undoable.ts)
  became section numbers, following the lists in "Chapter 1.11 plan" and "Chapter 1.12
  plan". Where a code comment would pass 90 characters the wording was tightened
  (1.4.5 `money-round.mts`). Kept at chapter level: titles, "Chapter 1.11 covers
  type-level programming" and similar whole-chapter pointers, and the Part 02
  prerequisite lists for 1.11.
- Not applied (Part 02 chapters sit at 6,950-7,000 words): "add (Section 1.11.x) at the
  first use" of `ReturnType`, `Parameters`, `Partial`/`Pick`/`Omit`/`Record` and
  `ComponentProps` in Part 02, and the 2.3.4/2.3.8 TS2558 citations (those files carry
  no "Chapter 1.11" text). Listed under "Needs author decision" in reviews/part-01.md.
- Refactor note for web/src/domain/ added to acme-orders/README.md (Part 01 changed
  nothing under web/: `git diff 90baa67..HEAD -- acme-orders/web` is empty).
- Part 01 totals: 12 chapters, 169 sections, 76,390 prose words (budget 78,600, -2.8%);
  Part 02 prose words changed by +3 in 2.1 and +3 in 2.7 only. PDF step skipped (no
  Pandoc or LaTeX).

## 2026-12-04 — Chapter 3.2 plan (approved automatically)

- 14 sections (3.2.1-3.2.14), 6,700 prose words; budgets per course/plans/chapter-3.2.md.
- Terms owned: Server Component (Next.js sense), Client Component (Next.js sense),
  `"use client"`, Server / Client Component boundary, serialization in RSC, request-time
  API (`cookies()`, `headers()`, `draftMode()`); React Server Function introduced in one
  paragraph with the full treatment deferred to 3.6.
- Lab: `web-next/src/products/{getProduct,listProducts}.ts`,
  `src/ui/AddToCartButton.tsx`, `(shop)/catalog/[sku]/page.tsx`,
  `(shop)/cart/page.tsx`; root layout reads the `tenant` cookie; catalog page lists from
  `listProducts`. No Server Action in 3.2 (button keeps local state; 3.6 replaces it).
- The plan adds a second lab section (3.2.8) for the cookie/boundary work; Part plan row
  3.2 counts that as one lab, so this is a split, not an addition.
- Outline fixed for 3.1.7/3.1.8: file names now match the written files
  (`3.1.07-dynamic-segments.md`, `3.1.08-common-mistakes-and-debugging.md`).


## 2026-12-04 — Chapter 3.2 review and lab decisions

- Lab: root layout awaits `cookies()`, so every web-next route renders `ƒ` from 3.2.8
  until Chapter 3.4 replaces the read with a deliberate strategy; accepted, and the
  build table is pasted in 3.2.8.
- `TenantBadge` is the chapter's second Client Component: it receives the tenant string
  as a prop, which is also the fix demonstrated for the `next/headers` boundary error.
- solutions app: `examples/3.2/solutions/` carries six routes, one per exercise; the two
  challenge answers copy the fixes into the app instead of editing the broken fixtures, so
  the fixtures stay broken for the clinic.
- 3.2.7's build table was captured with the layout before the cookie read was added, so
  the lab A output shows `○ /catalog` and `ƒ /catalog/[sku]`; 3.2.8 then adds the cookie
  and the all-`ƒ` table.
- `React Server Function` is defined in 3.2.4 in one paragraph, per the part plan, with the
  full treatment deferred to 3.6.


## 2026-12-04 — Chapter 3.3 decisions

- Staff home lives at `(backoffice)/backoffice/page.tsx` (URL `/backoffice`), not the plan's
  `(backoffice)/page.tsx`: the latter also resolves to `/`, and when both files were
  present the build succeeded and `/` kept rendering `app/page.tsx`, i.e. the competing
  page was silently not served.
- `error.tsx` must carry `"use client"`; Next.js 16.4.6 fails the build with "must be a
  Client Component".
- Parallel-slot completeness is validated at build time ("Unmatched app pages"); no
  runtime 404 for a missing `default.tsx` was observable in 16.4.6.
- A `notFound()` that runs after streaming starts answers 200 with the slot UI; a URL
  that matches no page answers 404 with the root `not-found.tsx`. The lab demonstrates both
  (`/catalog/nope` vs `/staff/nope`).


## 2026-12-04 — Chapter 3.4 decisions

- Chapter 3.4 is Data Fetching & Rendering Strategies; the deep cache model is 3.5, so the
  chapter references `"use cache"` and tags only as forward pointers.
- Fixture `examples/3.4/fetch-app` runs against `examples/3.4/mock-api.mjs` (port 3130),
  which increments a counter per request; every cache and dedupe claim is a counter value.
- Pages without a dynamic API are prerendered even when their fetch is uncached; `headers()`
  was added to the dedupe/sequential/parallel pages to move them to `ƒ` so timings are
  request-time, and the build table shows both states.
- Lab: `loadShopData` with `Promise.all` (300 ms + 300 ms → 0.308 s) and a streamed
  `Availability` panel (600 ms) with a one-line fallback.


## 2026-12-04 — Chapter 3.5 decisions

- Chapter 3.5 teaches Cache Components through `examples/3.5/cache-app`: `cacheComponents:
  true` (with the `partialPrefetching` migration warning recorded), a tagged `"use cache"`
  counter, and a route handler for invalidation.
- Measured: two curls return `data-counter="1"` both times; build table `○ / 15m 1y`; a
  one-argument `revalidateTag` fails as TS2554; `updateTag` in a route handler fails as a
  build error ("can only be called from within a Server Action"); `headers()` outside
  Suspense fails as blocking-prerender, and `instant = false` moves the route to `ƒ`.
- Observed limitation, stated in the text: `revalidateTag`/`revalidatePath` from the route
  handler answered `{"revalidated":true}` and the next request still rendered `1`. The
  chapter teaches the acceptance test (curl after write) instead of claiming success.
- `web-next` adoption of Cache Components is deferred to 3.6 because the tenant cookie in the
  root layout hits the blocking-prerender rule; the plan and 3.5.9 record the deferral.



## 2026-12-10 — Part 03 interim review fixes (author delegated all decisions)

Scope: every open finding of reviews/part-03.md (M2-M5, L1-L4, L6, L7 and the "Needs author
decision" list). nextjs.org was not reachable; the installed package ships its documentation
under `node_modules/next/dist/docs/`, which was used as the source for 16.4.6 behaviour and
named in the text; every behaviour claim below was also observed with `next build` and
`next start` on Node.js 26.14.0.

1. Missing owned terms. Each is defined where the Part plan puts it, except four that move:
   - 3.5.3: `"use cache: private"`, `"use cache: remote"`, cache key, in-memory cache (real
     runs: `app/key`, `restart.sh`, `variants/private.tsx`, `variants/remote.tsx`). The old
     claim that a `"use cache"` function reading `cookies()` silently caches the first
     visitor's answer was wrong for 16.4.6: the build fails with "`cookies()` can't be read
     inside `"use cache"`"; 3.5.3 and 3.5.10 now say so.
   - 3.5.5: stale-while-revalidate and read-your-writes ("publish-your-writes" is not a
     documented name and is dropped); 3.5.5 and 3.5.6 hold the `revalidateTag` and
     `revalidatePath` glossary rows. 3.5.2 defines `partialPrefetching` (row added).
   - 3.4.7: Partial Prerendering, static shell, dynamic hole (concept; 3.5.2 shows the
     `◐` marker, the prerendered shell file and the streamed hole in a real run).
   - Moved: intercepting route and parallel route ownership 3.1 -> 3.3.7 (3.1 had 63 words of
     headroom and 3.3 already teaches slots; new example `examples/3.3/intercept`, the
     router's soft-navigation headers are labelled as observed internals in a `::: version`
     box); `cacheHandlers` and `cacheMaxMemorySize` 3.5 -> 3.11 (3.5.3 names them);
     `refresh()` 3.5 -> 3.6 (3.5.5 names it); draft mode switch -> 3.7 (3.2.5 pointed at
     3.9, which has no draft mode in the plan). Plan term table, outline (3.3.7 title) and
     glossary updated.
2. Part plan: lab row 3.5 rewritten to what was delivered (fixtures `cache-app` and
   `config-app`, no `web-next` change, adoption in 3.6, `cacheHandlers` in 3.11); lab row 3.6
   gains the Cache Components adoption of `web-next`; "12 chapters" -> 11. Note added that
   chapters 3.1-3.5 do not reuse `web/src/domain/` (web-next has its own `src/products`);
   reuse is decided in the 3.6 lab, with no new file under `acme-orders/web`.
3. Node.js in version boxes: updated 26.13.1 -> 26.14.0 in the Part 02 chapter boxes (2.1-2.11),
   the Part 03 boxes (3.1-3.4) and the Part 03 plan. Evidence: every `$ node ...` command in
   book/02-react and book/03-nextjs that runs a saved example (395 commands) was re-run and
   compared with the pasted output after normalizing durations: 394 identical on 26.13.1 and
   393 on 26.14.0. The two differences are not version effects: `examples/2.4/clinic-stale-interval.tsx`
   is timer-flaky on both versions (ticks 5 or 6 on both), and `examples/2.6/clinic-test-retries.tsx`
   prints "calls: 1" on both where Section 2.6.8 shows "calls: 2" (pre-existing Part 02
   mismatch, not fixed here; for the Part 02 owner). The sentence in 2.1.7 "tested with Vite
   8.3.8 ... on Node.js 26.13.1" is a dated statement about the lab at that time (the lab
   has grown since) and is kept.
4. Words: lengths accepted; no padding. The additions above came from owned terms:
   3.1 6,937, 3.2 5,962, 3.3 5,940, 3.4 5,723, 3.5 6,959 prose words (range 5,500-7,000).
5. Cache Components consistency, observed on 16.4.6 with `cacheComponents: true`
   (`examples/3.5/config-app/probe-configs.sh`): route segment configs `dynamic`, `revalidate`,
   `dynamicParams`, `runtime` and `fetchCache` fail the build ("not compatible with
   `nextConfig.cacheComponents`"); the `fetch` options `cache: "force-cache"` and
   `next.revalidate` still apply; unset `partialPrefetching` only warns; `true` prints
   "Partial Prefetching enabled". The browser-side effect of `partialPrefetching` on `<Link>`
   is not tested. Stated in 3.5.2 with a `::: version` box; a pointer box in 3.4.7 and a
   sentence in 3.4.6 (the options still work with the cache on).
6. Invalidation demo: the earlier "no change after `revalidateTag`" was not a demo bug but
   the stale read of stale-while-revalidate (one read after the call). Observed:
   `revalidateTag(tag, "default")` and `"max"` give `1` then `2`; `{ expire: 0 }` gives `2` at
   once; `revalidatePath("/")` from a route handler gives `2` at once for this dynamic
   page; `updateTag` in a Server Action returns `2` in the POST response (read-your-writes)
   and the next ordinary request recomputes once more (`3`), left unexplained in the text.
   3.5.5, 3.5.6, 3.5.8-3.5.10, 3.5.12, 3.5.14 and 3.5.15 amended; the claim that the profile
   should match the cached function's profile was unsupported and removed; exercise 1 and 5
   solutions corrected (the `seconds` route is `ƒ` and shows no window; a Suspense hole is `◐`).
   Probes `probe.sh` and `restart.sh` are kept under `examples/3.5/cache-app/`.
7. Low items: `template.tsx` defined in 3.1.3 (example run) and its glossary row moved; glossary
   fully re-sorted alphabetically (rows unchanged); draft mode forward reference fixed (see 1);
   3.1.7 now points at Chapter 3.6 for input validation, 3.1.8 at Chapter 3.11 for secrets;
   web-next/`web/src/domain` note added to the plan (see 2).

## 2026-12-11 — Section 3.6.1 and the Chapter 3.6 outline list

- course/outline.md gets the 15-section list of Chapter 3.6 exactly as in the approved
  course/plans/chapter-3.6.md (rows 14 and 15 combine interview with quiz and summary with
  answer key, because the plan budgets them as one section each); file names
  3.6.02-what-is-a-server-action.md ... 3.6.15-summary-answer-key.md.
- 3.6.1 defines no glossary term. It names Server Action ahead of its definition in
  Section 3.6.2 only as the chapter topic; React Server Function was already defined in 3.2.4.
- nextjs.org was unreachable; the version box cites the documentation shipped in
  acme-orders/web-next/node_modules/next/dist/docs (Next.js 16.4.6) and says so.

## 2026-12-11 — Section 3.6.2

- Fixture `examples/3.6/actions-app` (default config, no Cache Components, in-memory cart) is
  the chapter's Server Action probe; it has its own `node_modules` (hard-linked from
  examples/3.5/cache-app, git-ignored) and is built with `npm run build`. The probe posts
  the form with `curl -F` (multipart), the encoding the 3.6 plan requires; the JavaScript
  path (`Next-Action` header, Flight body) was not run and is not claimed.
- Server Action and Action ID are defined here (Part plan ownership); the origin check and
  sequential dispatch are cited from the installed guide, flagged in a version callout.

## 2026-12-11 — Section 3.6.3

- The fixture `examples/3.6/actions-app` gains `app/seam/` (file-level action, Client Component
  caller, inline action with a captured variable) and `probe-seam.sh`; the two broken variants
  live in `examples/3.6/broken/` and the probe copies them in as temporary routes. Output is
  saved in `examples/3.6/seam-probe-output.txt` (Action IDs and build times vary per build).
- Defines "server reference" and the `"use server"` directive. The bound-argument form
  (`.bind`) stays with its Part plan owner later in 3.6; this section only shows a captured
  variable. Closure encryption is cited from the installed docs and only the absence of the
  plain value was observed; flagged in a version callout.


## 2026-12-11 — Section 3.6.4

- New fixture files in `examples/3.6/actions-app`: `app/forms/` (page, `form-actions.ts`,
  `LocalForm.tsx`), `probe-forms.sh`, `browser-probe.mjs`, `show-tags.sed`; output in
  `examples/3.6/forms-probe-output.txt`. The browser probe uses real Chrome through Playwright
  (PLAYWRIGHT_DIR env var; Playwright is not a dependency of the fixture).
- Observed fact for later sections: with JavaScript on, a Server Action that only mutates
  returns its result and no re-rendered route (page read 0 until reload); the no-JavaScript
  `POST` returns a whole document and so shows the new state. 3.6.8 must show the fix
  (`refresh()`, `updateTag`, `revalidatePath`) and re-run this with the JavaScript-on browser.
- Bound arguments (`.bind`) have no section in the approved plan; not covered in 3.6.4.

## 2026-12-11 Chapter 3.6: where "bound argument" is taught (orchestrator)

The Part plan gives "bound argument" (`.bind` on a Server Action) to Chapter 3.6, but
the approved chapter plan has no section for it and 3.6.3 deferred it "later in 3.6".
Decision: Section 3.6.7 (authorisation inside the action) owns it, because the point
to teach is that a bound value travels through the client and must be treated as
untrusted input. Section 3.6.8 reuses it. The writer of 3.6.7 must define it there and
add the glossary row; the chapter review checks the forward reference in 3.6.3.

## 2026-12-11 — Section 3.6.5

- Fixture `examples/3.6/actions-app` gains `app/validate/` (Zod schema, `addLine` action,
  `LineForm` Client Component, page), `browser-validate.mjs`, `probe-validate.sh`, the broken
  pair `examples/3.6/broken/no-previous-*`, and `zod` 4.6.7 in its package.json (hard-linked
  into the git-ignored node_modules from the repository root). Output saved in
  `examples/3.6/validate-probe-output.txt`.
- Defines "validation result state". Observed: the previous state reaches the action in the
  hidden field `$ACTION_1:1` as plain JSON, so it is untrusted input; the book does not use
  the term "bound argument", which stays with 3.6.7. `permalink` was not run.

## 2026-12-11 — Section 3.6.6

- New fixture files in `examples/3.6/actions-app`: `app/pending/` (slow action, `SubmitButton`,
  `SameComponentForm`, page), `browser-pending.mjs`, `probe-pending.sh`, and
  `examples/3.6/broken/status-in-server.tsx` (copied in as a temporary route by the probe,
  which rebuilds the good app afterwards). Output in `examples/3.6/pending-probe-output.txt`
  (the elapsed time of the JavaScript-off post varies).
- `useFormStatus` is owned by 2.8.4 and only cross-referenced; 3.6.6 defines "pending state"
  (glossary row) and tests the "inside a form" rule with the hook in the form's own component.
  The `useFormStatus` reference page is not shipped in the installed docs; only `forms.md` and
  `form.md` mention it, so the rest is from real runs. The `bound argument` stays with 3.6.7.

## 2026-12-11 — Section 3.6.7

- Fixture `examples/3.6/actions-app` gains `app/authz/` (store, `getSession` reading a
  `session` cookie through `cookies()`, two actions, page) and `probe-authz.sh`; output in
  `examples/3.6/authz-probe-output.txt`. The web-next lab has no session helper (only the
  tenant cookie in the layout), so the fixture defines a cookie-to-session map with fixed
  tokens and says real tokens are random (8.6).
- "bound argument" defined here (glossary row). Observed: with `.bind` in a Server Component
  the value is plain JSON in `$ACTION_n:1`, so it is untrusted; it was replayed with curl.
- 3.6.3 had no literal "later in 3.6" sentence in the book (only in decisions.md); a short
  parenthetical pointing to Section 3.6.7 was added where it discusses captured variables.

## 2026-12-11 — Section 3.6.8

- New fixture `examples/3.6/invalidate-app` (own package.json, `cacheComponents: true`, node_modules
  hard-linked from actions-app; it needs a separate app because `cacheComponents` rejects the
  `dynamic` segment config that actions-app routes use). Output in
  `examples/3.6/invalidate-probe-output.txt` (read counts are deterministic; fresh server per run).
- `refresh()` is owned and defined here, with "client router" and "write, then invalidate" (glossary
  rows). Observed on 16.4.6: with JavaScript on, only `refresh()`, `updateTag` and `revalidatePath`
  put the route in the action response; `revalidateTag(tag, "max")` does not; `refresh()` leaves
  the `"use cache"` value stale for later requests.
- The 3.5.5 "one more recompute" after `updateTag` reproduces only on the no-JavaScript document
  `POST` (also `revalidateTag` shows it one request later); it does not occur with JavaScript on.
  Cause not found (nextjs.org unreachable, source not read); 3.6.8 says so. 3.5.5 is not edited.

## 2026-12-11 — Section 3.6.9

- New fixture files in `examples/3.6/actions-app`: `app/outcomes/` (plain-form page for curl,
  `typed/` Client forms with `useActionState`, `orders/[id]`, `error.tsx`, `not-found.tsx`),
  `browser-outcomes.mjs`, `probe-outcomes.sh`; output in `examples/3.6/outcomes-probe-output.txt`
  (identical across two runs, including the error digest). The probe strips carriage returns
  from curl headers and wraps long browser lines so the pasted block is the full output.
- Defines "expected error (Server Action)", "unexpected error (Server Action)", `redirect()`
  and `notFound()` (Part plan owner 3.6). The 3.6.7 `500`s are the thrown-error path; the
  book now says to return a result for anything a real user can reach and throw for bugs and
  forged requests.
- Observed and recorded, cause unknown: with JavaScript off, `notFound()` in an action served
  Next.js's default 404 page, not the segment `not-found.tsx` (served with JavaScript on).
  The React error code 441 text was not looked up (react.dev unreachable); the book calls it
  a generic React error and does not quote its meaning.

## 2026-12-11 — Section 3.6.10

- web-next adopts Cache Components: `cacheComponents` and `partialPrefetching` both `true`
  (3.5.2: true for a new project). The root layout is no longer `async`; the cookie read is
  `src/ui/CurrentTenant.tsx` inside `Suspense` (rule of 3.5.7). All routes are now `◐`.
- The 3.4.8 `loadShopData` loader and `src/products/getCartCount.ts` are deleted: the catalog
  read is cached and static, the cart count is a per-shopper `Suspense` hole. The cart store,
  session map (fixed tokens `tok-ana`/acme, `tok-bo`/globex, as in 3.6.7) and `getCartCount`
  live in `src/shop/`. `zod` 4.6.7 is a web-next dependency.
- First tests in web-next: `web-next/test/cart.test.mts` (schema and cart store only; actions
  need a Next request context). The acme-orders `test` and `test:compiled` globs now include
  `web-next/test`; `npm test` runs 256 tests (253 before).
- The lab uses `revalidatePath("/catalog")`, not `refresh()`. Observed on 16.4.6 with
  `cacheComponents: true` and `partialPrefetching: true`: `refresh()` in the action returns the
  route (count visible in the payload) but the page kept the old count; with
  `partialPrefetching: false` it updated. Cause not found; 3.6.8 observed `refresh()` working in
  a fixture without `partialPrefetching`. 3.6.8 is not edited; chapter review should decide
  whether it needs a pointer.
- Observed and recorded, cause unknown: on a Cache Components route with Suspense holes the
  no-JavaScript document POST answers only the streamed holes (no shell), so the browser shows
  a blank page although the write succeeded. `export const instant = false` on the page did not
  change it (not in the book). This contradicts the progressive-enhancement promise of 3.6.4 for
  such routes; 3.6.10 says so, and Lab B (3.6.11), the clinic (3.6.12) and the summary need to
  carry the caveat. Needs author attention.
- Whether `revalidatePath("/catalog")` also recomputes the cached `getCatalog` here was not
  measured (3.6.8 saw it do so in its fixture); 3.6.10 says so in its version box.

## 2026-12-11 — Section 3.6.11

- Lab B in web-next: `publishProductAction` ends with `updateTag("products")` then
  `redirect("/catalog")`. `updateTag` chosen from the 3.6.8 runs (writer sees the write,
  the tag covers every reader). With the redirect all three calls looked identical in
  Chrome (the redirect's render recomputes the read); without it only `updateTag` showed
  the product on a second tab's first reload (`revalidateTag` max was one reload late).
  3.6.11 states both.
- `Session` gains `role: "staff" | "shopper"` (ana staff, bo shopper) and `canPublish`;
  `listProducts` is now an in-memory store with `addProduct`; the catalog is global, not
  per tenant (as before). Publish success is a redirect, so `PublishState` has no
  success member. `SubmitButton` got an optional `pendingLabel` (default unchanged).
  `npm test` runs 261 tests (256 before).
- Blank no-JavaScript POST (open finding of 3.6.10), bounded experiment: the POST answers
  200 with only the streamed holes whenever the route's prerendered shell has at least one
  `Suspense` hole (layout `CurrentTenant` alone, or the page's cart count alone, suffices);
  with no holes the whole document is returned. Not the cached read, not `instant = false`,
  not `partialPrefetching`. Source not read (minified bundle); mechanism (resume without the
  shell) is a hypothesis. `redirect()` after success is a verified workaround: 303 then a
  full GET (documented in redirecting.md). Invalid input and refusals still answer blank
  without JavaScript; Chapter 3.4/3.5 style fix for them is not known. 3.6.4's promise holds
  only for routes without holes or for redirecting outcomes. 3.6.12 (clinic) and the summary
  must carry this; 3.6.10's blank-page paragraph is not edited (the review can add a pointer).

## 2026-12-11 — Section 3.6.12

- New fixture `examples/3.6/clinic-app` (own package.json, `node_modules` hard-linked from
  `actions-app`, `cacheComponents` and `partialPrefetching` true): one route per mistake and
  `/api/state` (ground truth) and `/api/reset` route handlers. Probes and outputs listed in
  progress.md; all re-run on 2026-12-11, none reused from earlier sections.
- Seven mistakes, chosen from the 3.6.7 to 3.6.11 findings. The `refresh()` ignored with
  `partialPrefetching` finding is not a clinic item: it was not re-run and its cause is
  unknown (3.6.10 states it).
- Request id for idempotency is minted in a Client Component after hydration (an effect) and
  again after each completed submit, so it identifies one intended order. Minting it in
  `useState` initialiser was not tried (risk of a hydration mismatch on the SSR value).
  The server claims the id before the first `await`; a real system adds a unique constraint.
- Observed (not in the book): a no-JavaScript POST to the plain `raiseBroken` form answered a
  page showing the new price (100) while the next GET still showed the cached 0; the clinic
  therefore demonstrates mistake 1 with JavaScript on in Chrome, where the page stays at 0.
- `check-refs` reports 2 broken references that predate this section (3.6.7 cites Sections
  8.6 and 8.10, which do not exist yet); 3.6.12 adds only a forward reference to Chapter 7.3.


## 2026-12-11 — Section 3.6.13

- Exercises are starters in `examples/3.6/exercises/` (`ex-validate`, `ex-authorise`,
  `ex-idempotent`, `ex-invalidate`, `ex-redirect` as `.mts`, `ex-pending.tsx`), each with a
  `*.test.*` that imports the reader's file, or the solution in `examples/3.6/solutions/` when
  `SOLUTION=1`. The Answer Key (3.6.15) copies the solutions from there. Output in
  `examples/3.6/exercises-output.txt`.
- Actions cannot run outside Next.js, so the exercise actions take `updateTag`/`refresh`/
  `redirect`/`getSession` as parameters and the tests use fakes (the fake `redirect` throws, as
  the real one does, 3.6.9). Verification is therefore of the logic, not of `next start`; the
  section says so in a `::: version` callout.
- `ex-invalidate`: `raisePriceAction` -> `updateTag("price")`; `saveNoteAction` (uncached read)
  -> `refresh()`, which is already right in the starter. `ex-pending` uses happy-dom and React
  `act`, pending state observed there, not in Chrome.
- Root `tsconfig.json` (read by tsx) and `examples/tsconfig.react.json` now also include
  `examples/3.6/exercises/*` and `examples/3.6/solutions/*` (needed for the JSX test).

## 2026-12-11 — Section 3.6.14

- Interview and quiz share one file (`3.6.14-interview-quiz.md`) as the outline lists; questions
  only, answers drafted in `course/plans/answers-3.6.14.md` for the 3.6.15 Answer Key.
- One run was added, `examples/3.6/quiz/action-id-probe-output.txt` (3.6.2's probe re-run),
  because the 400 for an unknown Action ID had no saved output file. No broken quiz code.
- The section is shorter than the plan (621 words against 980): questions only, no model
  answers, so the plan's figure included answer text that now lives in 3.6.15.

## 2026-12-11 — Section 3.6.15 (Answer Key)

- The Answer Key answers were re-checked against the saved outputs before copying. Two
  drafted answers changed: interview 7 claimed that without a redirect only `updateTag`
  showed the new product on a second tab's first reload; lab-publish-probe-output.txt
  ran only `updateTag` and `revalidateTag` "max" without it, so the answer now says
  `revalidatePath` was not run that way. Interview 12 said a `Date` and `Set` "arrived
  as values"; the probe printed ISO text and `["a"]`, so the answer says they arrived
  without claiming their runtime type. Interview 6 now quotes the page text exactly
  ("Could not save the order").
- Answers are condensed to fit the 3.6.15 ceiling (682 words, headings included); each
  keeps its cited saved file in 3.6.14's plan history (git), not in the book.
- Solution `ex-validate.mts` was re-wrapped (one line over 90 columns); behaviour
  unchanged, `SOLUTION=1` tests pass.
- 3.6.7 cited Sections 8.6 and 8.10; Part 08 numbers chapters only, so both now read
  "Chapter 8.6" and "Chapter 8.10".
- `course/plans/answers-3.6.14.md` deleted; its content lives in 3.6.15.

## 2026-12-11 — Chapter 3.6 review resolution (reviews/chapter-3.6.md)

The author delegated the six "needs author decision" items to the orchestrator.

- Decision 1 (H-1, H-2 qualifiers): kept per section, as compressed sentences, not one
  shared callout. `refresh()` qualifier (fully dynamic fixture, `instant = false`,
  `partialPrefetching` unset; on the `partialPrefetching: true` catalog the cart stayed
  at 0; cause unknown) in 3.6.8 (text and version note), glossary rows `refresh()` and
  `write, then invalidate`, cheat-sheet row, exercise 4 (text, starter comment, solution
  comment in examples/3.6 and 3.6.15), quiz 4, interview 7 and answer 7. "Works without
  JavaScript" qualifier ("on a route without `Suspense` holes", pointing to Sections
  3.6.10 and 3.6.11) in 3.6.1 objective 2, 3.6.4 (new paragraph after the "page still
  read 0" paragraph), 3.6.5, 3.6.9, the glossary rows `progressive enhancement (Next.js
  sense)`, `form action (Next.js sense)`, `validation result state` and `expected error
  (Server Action)`, the cheat-sheet intro and interview answer 4. 3.6.10 now points
  forward ("Section 3.6.11 fixes the success case only"). Optional pointers added to the
  closed Section 3.5.5 (+14 words; Chapter 3.5 prose 6,973, still within 5,500-7,000).
- Decision 2 (interview answers): answers 1 to 7, 9 and 11 were expanded moderately;
  8, 10 and 12 stay short. The chapter total (6,947 prose words) is the limit, so the
  plan target of 3.6.15 was raised from 620 to 710 words (ceiling 781, was 682) in
  course/plans/chapter-3.6.md. Section 3.6.15 now has 781 words, headings included.
- Decision 3 (orphan file): `grep -r AddToCartButton` found no import under
  acme-orders/web-next (only the file itself and the history in Section 3.2.7), so
  `src/ui/AddToCartButton.tsx` was deleted; tests (261), `npm run typecheck` and
  `npm run build:web-next` stay green. Section 3.6.10 says that `/cart` stays a
  placeholder until a later chapter and that the file is deleted. No feature added.
- Decision 4 (probes): examples/3.6/probe-lib.sh holds `wait_for` (every wait loop gives
  up after 90 s) and `build_quiet`; every probe sources it and builds before starting a
  server, so none depends on another's leftovers (clinic probes through clinic-lib.sh).
  probe-publish.sh now prints `# run N:` titles and carries its own `sed` edits (the
  printed, non-cumulative `sed` chain in 3.6.11 is gone; the book shows the script's
  edits). The `refresh()` variants moved to the new probe-refresh.sh, which also edits the
  `{ revalidatePath, updateTag }` import that 3.6.11 introduced. Every probe was re-run
  and its saved output file refreshed: seam (untruncated error text, `fold -s -w 88`, new
  IDs), authz (new bound-id hash), pending (1.6 s), outcomes (new digest 4050177496 and a
  `notFound()`-inside-`try` run), lab-cart (route table now lists `/backoffice/publish`;
  261 tests), lab-cart-refresh (new file), lab-publish; the rest were byte-identical.
- Decision 5: Chrome for Testing 158.0.8127.36 and Playwright 1.63.0 added to
  course/versions.md as tool rows with the commands that printed them.
- Decision 6: the 3.6.15 cheat sheet stays a table. House precedent: 3.5.14 uses a
  `Question | Answer | Where it lives` table for its cheat sheet.
- M-1: the 3.6.11 rationale now states what was measured (all three calls gave the
  writer the mug with the redirect, the cause inferred from Section 3.6.8; without the
  redirect `updateTag` gave the second tab the mug and `revalidateTag` "max" did not;
  `revalidatePath` was not run that way, so the "only `updateTag`" claim is not made).
- M-2: further reading uses `getting-started/mutating-data`, `guides/server-actions`,
  `guides/forms`, the two react.dev hook pages and four API pages, all links the installed
  docs themselves use. Stated in the book: none was fetched (nextjs.org and react.dev
  were blocked by the session network).
- M-4 and M-5: `notFound()` inside `try` was run (fixture action `openTrapped`, form
  `trapnf`): `200`, and the `catch` ran. 3.6.15 now says claims come from runs or from the
  shipped docs named below.
- M-8: 3.6.5 shows the whole `schema.ts`; 3.6.6 shows `slowAdd` and `SameComponentForm`;
  3.6.9 shows `placeOrder`, `placeTrapped`, `refuseTyped`, `refuseThrown` and
  `openTrapped` (code is not counted in the word ceilings).
- Chapter 3.6 prose: 6,947 words; all sections at or under their ceilings (3.6.15
  against the raised one).

## 2026-12-11 — Chapter 3.7 plan (approved automatically)

- 15 sections (3.7.1-3.7.15), default anatomy mapping with eight core sections: 3.7.2
  Route Handler, 3.7.3 `NextRequest`/`NextResponse`/`params`, 3.7.4 bodies and errors,
  3.7.5 `GET` caching, 3.7.6 Web Streams, 3.7.7 draft mode and `after()`, 3.7.8 BFF,
  3.7.9 idempotent `POST`; labs 3.7.10 and 3.7.11; clinic 3.7.12; exercises 3.7.13;
  interview and quiz combined in 3.7.14; summary and answer key combined in 3.7.15 (the
  3.6 shape). Budget 6,940 prose words, +10% section ceilings, hard cap 7,000. The Part
  plan budget for 3.7 is raised from 6,400 to 6,940 (+8.4%, inside the 10% rule), the
  same allowance 3.6 received.
- Terms owned as in the Part plan: Route Handler, BFF, `NextRequest`, `NextResponse`, Web
  Streams, draft mode. Added to the Part plan term table: `connection()` (3.7.5),
  `after()` (3.7.7), the `RouteContext` helper (3.7.3). `idempotency key` is not defined
  here: `idempotent action` stays with 3.6.12, HTTP semantics with 7.1, error design and
  key lifetime with 7.3, database constraints with 6.7.
- Verified on Next.js 16.4.6 (scratch copy of web-next, `next build` and `next start`;
  details and the 13 numbered facts in course/plans/chapter-3.7.md), surprises:
  (1) with Cache Components a `GET` handler that reads nothing at request time is
  prerendered (`○`, `s-maxage=31536000`) and an in-memory read is frozen at build time;
  (2) route-handler and page/action bundles hold separate copies of a module, so
  module-level stores (3.6's `Map` and array) are NOT shared between a Route Handler and
  the page or action, fixed by a `globalThis` singleton; (3) a throwing static `GET`
  fails `next build`; (4) `after()` in a prerendered `GET` runs at build time only;
  (5) `RouteContext` needs generated types (`TS2304` without `next typegen` or a build);
  (6) `export const dynamic` in a route fails the build with `cacheComponents`; (7) a
  `GET`-only file answered `OPTIONS` with `405`, not the automatic `204` the shipped
  `route.md` describes, and a draft-mode bypass cookie value did not change across three
  builds although `draft-mode.md` says it does (both reported as observations, not
  resolved); (8) a Server Component that `fetch`es its own route fails the build with the
  blocking-prerender error outside Suspense.
- Deviations from the Part plan lab row 3.7: the catalog and cart Server Components keep
  calling shared functions instead of `fetch`ing the new routes (surprises 2 and 8, and
  the shipped BFF guide); a Client Component `LiveCatalog` is the real `fetch` consumer;
  tests are `web-next/test/api.test.mts` (repository convention) not `.mjs`; 3.6's
  in-memory stores move onto a `globalThis` singleton in the 3.7.10 lab (no signature
  change, chapter 3.6 text not edited).
- Outline gets the 15-section list for 3.7; progress.md status of 3.7 is "planned" and
  "Next:" stays 3.7.1.

## 2026-12-11 — Section 3.7.2 examples

- Fixture `examples/3.7/handlers-app` (cacheComponents and partialPrefetching true; the
  latter silences a build warning seen without it) is reused by 3.7.3 to 3.7.7; its
  `node_modules` is hard-linked (`cp -al`) from `examples/3.6/actions-app`.
- `examples/3.7/probe-lib.sh` is the 3.6 library plus `start_next <port>` (refuses a
  port that already answers, starts in its own process group), `stop_next` (kills only
  that group, no `pkill`) and `build_table` (one build, prints the route table).
- Observed on 16.4.6 (`next start`, curl 8.5.0): a `PUT` to a `GET`-only file answers
  `405` with two separate `Allow` header lines (`GET`, `HEAD`) and body `Method Not
  Allowed`; the chapter plan's fact 9 had one `Allow: GET` line. The book prints the
  observed lines and claims nothing about `OPTIONS` here.

## 2026-12-11 — Section 3.7.3 examples

- The 3.7.3 routes live in `examples/3.7/next-request/` and the probe copies them into
  the `handlers-app` fixture and removes them again, so the 3.7.2 route table stays
  one route. `RouteContext` is shown but the book types `params` by hand (explicit
  `Context` type), so a fresh clone passes `tsc` with no build.
- Observed on 16.4.6: `npx next typegen` takes no `--experimental-next-config-strip-types`
  flag (it errors on it); plain `npx next typegen` generated the types. `GET` routes that
  read `params` (`items/[id]`, `typed/[id]`) are `ƒ`. `Number("abc")` makes `/api/items/abc`
  answer `404`. Not run: `next dev`, `request.cookies.set`, `getAll`, `delete`, `has`.


## 2026-12-11 — Section 3.7.4 choices

- Error shape for Route Handlers in this book: `{ error: { code, message, fields? } }`;
  validation failure is `400` (stated as a convention, `422` named as the other).
- Order of checks in a handler: `401` before the body is read, then JSON parse, schema,
  `403`, `404`; a catch-all returns a generic `500` body and logs the real error.
- Examples under examples/3.7/bodies/ are `.ts` (routes use the `@/` alias and `next/*`
  imports), so the probe copies them into the handlers-app fixture and type-checks there;
  they are outside `npm run typecheck:examples`. Tests run with `tsx --test` (the runner
  of `npm test` in acme-orders); `node --test` alone was not tried on `next/server`.
- Observed on 16.4.6: outside Next, `cookies()` rejects with "`cookies` was called outside
  a request scope." and `cacheTag()` throws "`cacheTag()` is only available with the
  `cacheComponents` config." (the plan's fact 13 text lacked the final period).

## 2026-12-11 — Section 3.7.5 choices

- Fixture `examples/3.7/get-caching/` (probe `probe-get.sh`, port 3175). The plan's static
  example had to be a constant: `new Date()` alone made a `GET` `ƒ` (route `clock`), so the
  frozen case uses a constant (`static`) and an in-memory array (`frozen`).
- `updateTag` is callable only from a Server Action (shipped `updateTag.md`), so the
  tagged-read demo clicks a button in Chrome 158 (Playwright 1.63.0, `PLAYWRIGHT_DIR`,
  `browser-publish.mjs`); the product list sits on `globalThis` (plan fact 3).
- Observed on 16.4.6 and not in the plan: the `boom` build error also prints the route
  and the source line; the `force-static` build error points at `route.ts:2:14`.
- Not run, so not taught: non-`GET` methods in a prerendered file, `next dev`, CDN.

## 2026-12-11 — Section 3.7.6 examples

- Fixture `examples/3.7/streams/` (routes copied into `handlers-app` by `probe-stream.sh`
  and removed again); `stamp.sh` prints milliseconds since the request per line so the
  chunk spacing is in the saved output. Port 3176.
- Observed on 16.4.6 (`next start`, curl 8.5.0): a gzip request got no `Content-Encoding`
  for `application/x-ndjson` but gzip for `text/plain`, chunk spacing kept (cause not
  investigated, stated as such); a stream route with timers and no `connection()` was `ƒ`
  anyway, so the book only says `connection()` makes the handler run per request.
  A `pull` that throws after enqueueing twice at once delivers no lines (the queue is
  discarded), so the `boom` route waits 300 ms between pulls; the client then gets two
  lines and a broken connection. A leaked `setInterval` that calls `enqueue` after the
  client left logs `uncaughtException` per tick; the server stayed up.
- Backpressure is shown (about 200 of 1,000 pulls for a 1 MB/s curl) because it ran; the
  stalled count varies (150 to 200 in scratch runs), so the book says "about 200".
- Ad hoc runs of `start_next` from the interactive tool shell leave a server behind (the
  `setsid` call forks there, so the recorded pid is not the server's); inside `bash
  script.sh` it works. Probes must be run as scripts. check-refs lists Section 7.7 as
  missing like other Part 07 and later targets (7.1, 7.3, 8.4, 9.3 in 3.7.4 and 3.7.5).

## 2026-12-11 — Section 3.7.7 findings

- Fixture `examples/3.7/draft/` (routes copied into `handlers-app` by `probe-draft.sh`,
  port 3177, `DRAFT_SECRET` exported by the probe); output `examples/3.7/draft-probe-output.txt`.
- Bypass cookie across builds, resolved as an observation: same value with `.next` kept
  (build A and B), new value after `rm -rf .next`. The installed
  `dist/build/preview-key-utils.js` reads and writes `.next/cache/.previewinfo` (14-day
  expiry at build time; no file when running in Docker). The shipped `draft-mode.md` says
  each `next build` generates a new value; the book reports both and picks no side.
- Observed, contradicting Section 3.2.5 and the glossary row "request-time API": reading
  `draftMode()` does not make a route `ƒ` (a `GET` handler and a page both built `○` and
  answered `isEnabled` true with the cookie). Not edited in 3.2.5; flagged in the 3.7.7
  version box and for the chapter review.
- Plan fact 6 ("~500 ms after the response") was the callback's own 500 ms sleep: the
  callback started about 2 to 4 ms after the handler returned; the client waited ~5 to 11 ms.
- Under draft mode a `"use cache"` read and a cached page re-ran on every request and
  the plain copy was not replaced; `x-nextjs-cache` still said `HIT` on those responses
  (cause not investigated). `enable()` inside a cache scope not run.
- 3.7.7 prose is 450 words (target 420, ceiling 462); chapter running total 2,994.

## 2026-12-11 — Section 3.7.8 findings

- Fixture `examples/3.7/bff/` (copied into `handlers-app` by `probe-bff.sh`, port 3178);
  output `examples/3.7/bff-probe-output.txt` (two runs identical). The plan's fact 3 and
  fact 12 were re-run and held: plain module store gives route 2 / page 0 and, after a
  Chrome 158 action click, page 1 / route 2; a `globalThis` singleton gives 2 / 2, then 3 / 3.
- The probe uses a purpose-built `store.plain.ts`/`store.shared.ts` pair rather than
  web-next; the web-next change is 3.7.10's.
- Glossary rows added: BFF, `shared singleton (globalThis)` (the plan left this optional).
- `Section 3.8` is wrong form for a chapter-level pointer: used `Chapter 3.8` (check-refs).
  Existing check-refs "broken" items (3.7.4: Section 7.1, 7.3, 8.4; 3.7.5: 9.3; 3.7.6: 7.7;
  3.7.2/3.7.3 not listed) are earlier sections' `Section` forms for Part 07+ targets.
- Not run and said so: `next dev`, several instances, Host-header misuse, why Next.js splits
  module copies. 3.7.8 prose is 499 words (target 460, ceiling 506).

## 2026-12-11 — Section 3.7.9 choices

- Header name is `Idempotency-Key` (the task and common practice), not the chapter plan's
  `x-idempotency-key`; the replay marker is `idempotent-replayed: true`.
- Replay answers `200` (plan) with the stored body, not the original `201`; a key reused with
  a different body answers `409` (`422` named as the other choice). An overlapping duplicate
  awaits the first request's stored promise (and so also gets `200`), rather than a `409`.
- A claim is `{ fingerprint, reply: Promise }` under `JSON.stringify([tenant, user, key])`;
  an invalid body never claims; a rejected create deletes its claim; keys over 64 characters
  are treated like a missing key. The key check sits in the core, so the route's order is
  401, JSON parse, then core (key, schema, claim).
- Fixture `examples/3.7/idempotent/` (core `orders.ts`, `orders/route.ts`, `broken/late.ts`
  and `late/route.ts`, `test/orders.test.ts`), probe port 3179, output
  `examples/3.7/idempotent-probe-output.txt` (two runs identical; the first line of the two
  overlapping curls is `201` then `200` in both, the book says it can vary).
- Probe lesson: two overlapping curls that print the body interleave their output, so the
  concurrent runs print only `%{http_code}`.
- Not run: `next dev`, several instances, key expiry, the IETF draft (not fetched; said so).
- 3.7.9 prose is 439 words incl. headings (target 400, ceiling 440); chapter total 3,932.
- The 3.7.11 lab can reuse `orders.ts` and the two routes; its `src/api/orders.ts` and
  `src/orders/orderStore.ts` names come from the chapter plan.

## 2026-12-11 Chapter 3.7: header name is `Idempotency-Key` (orchestrator)

Section 3.7.9 teaches `Idempotency-Key`; the Part 03 plan's 3.8 lab row said
`x-idempotency-key`. Decision: the whole of Part 03 uses `Idempotency-Key`. The 3.8
lab row in course/plans/part-03.md is amended; the 3.8 writers must use it.

## 2026-12-11 — Section 3.7.10 findings

- Lab A built in `acme-orders/web-next` as planned: `shared(name, make)` in
  `src/shop/store.ts`, `listProducts.ts` and `cartStore.ts` on it, `src/api/products.ts`,
  `src/api/health.ts`, three routes, `test/api.test.mts` (7 tests; `npm test` is now 268).
  Route table: `/api/products` `○ 1m 1h`, `/api/products/[sku]` `ƒ` (reads the `tenant`
  cookie), `/api/health` `ƒ` (`connection()`). The tenant cookie is read in the `[sku]`
  handler through `request.cookies` and echoed in the body (nothing tenant-specific is
  priced yet).
- Observed, against plan fact 3 as worded: with plain arrays a route that goes through
  the tagged `getCatalog()` still lists a product the 3.6 action published (the cached
  read shares the action's copy); only a handler that reads `listProducts()` itself
  (`/api/direct`, run 2 of `probe-lab.sh`) misses it. The singleton fixes the direct
  read (run 3). Cause not investigated. Lab B's order and cart reads are direct reads.
- Both handlers fail outside Next.js (`cacheTag()` is only available with
  `cacheComponents`; `connection` was called outside a request scope), so the tests call
  core functions only and assert those two messages.
- 3.6 probes re-run after the move: `probe-publish.sh` identical to the saved output;
  `probe-lab.sh` identical apart from the route table (three new `/api` routes and the
  Static and Dynamic legend lines). 3.6.10's printed route table is therefore older than
  the app after 3.7.10; no 3.6 section edited (chapter review decides).
- Probe leaves `.next` rebuilt from the real tree: a stale run-3 build referenced the
  removed `app/api/direct` and broke `tsc -p web-next` until rebuilt.
- 3.7.10 prose is 473 words incl. headings (target 430, ceiling 473); chapter total 4,405.

## 2026-12-11 — Section 3.7.11 findings

- Lab B built in `acme-orders/web-next` as planned (see progress log). `npm test` is 275
  (268 + 7 in `test/orders.test.mts`). The orders `GET` lists the caller's own orders
  (same tenant and user); `POST` validates before it claims, an unknown SKU is `400`
  `unknown_product` and claims nothing.
- Tenant mismatch rule is the 3.6.7 action's: the `session` cookie's tenant must equal the
  `tenant` cookie (default `public`), so `tok-ana` with no `tenant` cookie is `403`.
- `LiveCatalog` renders a `<table>`, not a `<ul>`: the saved 3.6.11 probe counts
  `main li`, and a second list on `/catalog` changed its output (run once, then fixed);
  after the change `probe-publish.sh` is identical to its saved output and `probe-lab.sh`
  differs only in the route table. 3.6 chapter text is untouched.
- Probe lesson: a bare `wait` in a probe that started the server with `&` waits for the
  server too and hangs; name the curl pids (`wait "${pids[@]}"`).
- Not run: `next dev`, JavaScript disabled, the failed-fetch branch of `LiveCatalog`,
  other browsers, several instances. No glossary row added (no new term).
- 3.7.11 prose is 461 words incl. headings (target 430, ceiling 473); chapter total 4,866.

## 2026-12-11 — Section 3.7.12 choices

- Eight mistakes, all re-run in one probe, `examples/3.7/clinic/probe-clinic.sh` (port
  3181, output `examples/3.7/clinic-probe-output.txt`): one build serves mistakes 1 to 6;
  mistake 7 is `tsc`, mistake 8 and the build-time throw are two failing builds. New
  fixture files only for what the earlier fixtures lacked (`add`, `boom-fixed`,
  `leak-fixed`, `after-fixed`, `params/[id]`, counter plain and shared, `/direct`, a
  self-fetch page); the rest are copied from get-caching, streams, idempotent, draft and
  broken.
- The route-versus-page split is shown with `curl` only (a route write, a page read) and
  a module-load log line carrying a random copy id; no Chrome run, so the action-write
  direction of 3.7.8 is not repeated.
- The tagged-read fix for the frozen route is named with a pointer to 3.7.5 and flagged
  "not re-run here" (`updateTag` needs a browser-run action). Not shown: an unguarded
  draft-mode route and the `401`-versus-leak case (3.7.8 and 3.7.7 cover the guarded
  forms); the book says the draft case was not run.
- The `RouteContext` `TS2304` case and `force-static` build failure from the plan list
  are left to 3.7.3 and 3.7.5, where they are already run; the 350-word ceiling had no room.
- Leaked-tick count (five) and the order of two overlapping `curl` lines vary per run.

## 2026-12-11 — Section 3.7.13 choices

- The six exercises follow the orchestrator's task, not the plan's list (a) to (f): error
  shape (guided), await `params` (guided), idempotent order core (independent), clean
  stream cancel (independent), static-versus-dynamic classifier (challenge), BFF aggregator
  that never forwards a secret (challenge). Draft-mode and `after()` exercises are dropped
  (they need a request and a browser); `after()` timing stays in 3.7.7.
- Layout: starters and tests in `examples/3.7/exercises/`, solutions in
  `examples/3.7/solutions/`, `SOLUTION=1` as in 3.6.13. Exercise 2 is a `tsc` check: the
  starter is `exercises/broken/ex-await-params/` with its own `tsconfig.json` (already
  excluded from `typecheck:examples` by `*/exercises/broken/**`); its solution is
  `solutions/ex-await-params/` (a `.ts` file, not in the `.mts` include). The test runs
  `npx tsc -p` on the folder and also calls `GET` with a plain `Request`.
- No change to `tsconfig.json` or `examples/tsconfig.react.json`: every starter and
  solution is `.mts` and uses no JSX; `typecheck:examples` passes.
- Fakes replace everything Next-bound: injected `Timers`, `Store`, `Upstream`. The
  classifier works on a `Read` vocabulary taken from the rules of 3.7.5 (a table test), not
  on a build.
- The exercises section points to 3.7.15 for solutions (forward reference; the Answer Key
  must list all six, re-run with `SOLUTION=1`, and note that the starters fail 26 of 37
  tests). Section 3.7.15's plan row for the exercises list differs from this list.
- 3.7.13 prose is 230 words incl. headings (plan 210, ceiling 231); chapter total 5,448.

## 2026-12-11 — Section 3.7.14 choices

- Questions only (12 interview, 9 quiz); the answers draft is `course/plans/answers-3.7.14.md`
  and the 3.7.15 writer copies it, then deletes it. Every quiz item reuses an existing
  saved output, so no `examples/3.7/quiz/` folder was created.
- Section 3.7.12 says the tagged-read fix was "not re-run here"; 3.7.5 did run it
  (`tagged` in `get-probe-output.txt`). The answers draft cites 3.7.5.
- 3.7.14 prose is 578 words incl. headings (the plan's 960 included answers); chapter total
  6,026, leaving 974 words for 3.7.15 under the 7,000 cap. The 21 answers plus six
  exercise solutions will not fit in 974 prose words unless the Answer Key's code and
  quoted output count as code; the 3.7.15 writer or orchestrator must budget this.

## 2026-12-11 — Section 3.7.15 choices

- 3.7.15 ceiling raised from 770 to 900 prose words (chapter plan row 15 amended); it
  landed at 895, chapter total 6,923, inside the 6,950 limit set for the chapter.
- Answers copied from `course/plans/answers-3.7.14.md` were re-verified against the saved
  outputs; none was contradicted. Dropped as unverifiable from a saved file: the 150 to
  200 backpressure range, the `Host` reasoning and the "installed source" wording for
  `.previewinfo`. The draft file was deleted.
- Further reading: all nine nextjs.org URLs appear as links in the installed docs, so none
  was changed. Section 3.7.12 now says the tagged read was run in Section 3.7.5.

## 2026-12-11 — Chapter 3.7 review resolution (reviews/chapter-3.7.md)

The author delegated the seven "needs author decision" items to the orchestrator.

- Decision 1 (answers, M-6/M-11): the condensed interview answers are accepted. The 77
  free words went to the missing follow-up in answer 9 (a `"use cache"` read re-ran on every
  request with the bypass cookie, `run` 1 and 2, and the next plain request still got the
  build's copy), the cookie-authenticated `POST` point in answer 2 ("its own origin or CSRF
  defence"), and a one-clause reason for most quiz answers. To fit, the interview and
  quiz questions of 3.7.14 lost their hint sentences and the Answer Key lost its solution
  labels' detail and one sentence of answer 3; 3.7.14 landed at 532 words. Chapter prose is
  6,979 (cap 7,000, target 6,980). Ceilings: the plan note "the orchestrator raises another
  section's budget" was used once: 3.7.14 target 960 to 560 (ceiling 616, its answers live
  in 3.7.15) and 3.7.15 target 700 to 850 (ceiling 935, replacing the 900 of the 3.7.15
  entry); 3.7.15 landed at 932. Every other section is at or under its plan ceiling
  (3.7.7 462/462, 3.7.11 473/473, 3.7.8 505/506).
- Decision 2 (H-1): the review's wording applied at all sites: 3.2.5, 3.2.13, 3.4.7, 3.4.12,
  glossary rows `request-time API` and `dynamic API`, plus 3.7.7's pointer to the shipped
  `04-glossary.md` ("Request-time APIs"). 3.4.15 answer 7 no longer lists `draftMode()`.
  3.2 now 5,994 words (3.2.5 at 456 of 550, 3.2.13 at 218 of 220), 3.4 5,737 (3.4.7 at 630 of
  715). The `draftMode()` word in the 3.2.13 cheat-sheet code comment (async APIs) stays.
- Decision 3 (M-9, L-7): one-line pointers in 3.6.10 (route table, 275 tests, `LiveCatalog`
  on `/catalog`), 3.6.11 (`listProducts.ts`, 275 tests) and 3.6.12 (the `globalThis` store
  behind `/api/state`, Section 3.7.8); a few words trimmed in 3.6.10 (90-second sentence,
  Part 08 aside, "wrapped to 88 columns"), 3.6.11 ("Staff land on the catalog.") and 3.6.12 so
  the sections stay under their ceilings (3.6.11 484/484, 3.6.12 395/396); Chapter 3.6 prose
  is 6,937. `examples/3.6/lab-cart-probe-output.txt` was not re-saved (its route table is older;
  3.7.10 and 3.7.11 say how it differs). The decision-log sentence of the chapter plan, "the 3.6
  chapter text is not edited", is superseded by this entry.
- Decision 4 (M-8): fifth recorded deviation from the Part plan row 3.7: no `web-next`
  route uses Web Streams; 3.7.6 teaches them on the `handlers-app` fixture. Recorded in the
  chapter plan ("Deviations", item 5) and in the Part plan row. No route added.
- Decision 5 (M-2): each unsupported sentence was deleted or weakened, none needed a run:
  3.7.4 CSRF (now "documented for Server Actions; none described for Route Handlers, not
  tested"), 3.7.9 other APIs' `201` and the payment-API/IETF sentence (header name and codes
  are my choices, no specification consulted), 3.7.5 and 3.7.1 ("until the next build",
  `frozen` "I never rebuilt"), "bundled apart" and "each bundle" (four places plus the
  `shared singleton` glossary row and fixture comments) now say separate copies of the module,
  cause not investigated; 3.7.6 backpressure says "ran ahead ... then stalled"; 3.7.15
  line 6 says every claim is a run, a shipped doc, or marked as reasoning or not run.
- Decision 6 (M-4, M-5): short fixture files are printed (list in the review's resolution
  section); the rest are cited by folder. `npm install` sentence in 3.7.2, a GUIDE.md paragraph
  on Next.js fixtures, and `need_install` in `examples/3.7/probe-lib.sh`. Checked on a copy
  of `handlers-app` without `node_modules`: `npm install` 11 s, 0 vulnerabilities, build and
  `probe-handler.sh` pass; with `node_modules` removed the probe stops with the message.
- Decision 7 (M-10): curl 8.5.0 row in course/versions.md (source: `curl --version`); the
  3.7.1 version box lists Chrome for Testing 158.0.8127.36 and Playwright 1.63.0.
- M-1, M-3, M-6, M-7 and L-1 to L-14 fixed as the review proposed (see the review's
  Resolution section). Added glossary row `frozen read`; `Web Streams` row says "web
  standard (WHATWG)"; `NextResponse` row follows M-1. The chapter plan's `x-idempotency-key`
  leftover now says `Idempotency-Key` (L-14).
- Verification: no printed output changed. After the fixture-comment edits the probes
  `probe-bff.sh` and `probe-idempotent.sh` reproduced their saved files byte for byte;
  `probe-get.sh`, `lab-products/probe-lab.sh` and `lab-orders/probe-orders.sh` differed only in
  values the text declares as varying (and the `/api/orders` route row the lab-products
  probe prints at HEAD). acme-orders `npm test` 275, `npm run typecheck`, `npm run
  build:web-next`, check-book, check-refs, `npm run typecheck:examples` and site tests pass.

## 2026-12-11 — Chapter 3.8 plan (approved automatically)

- 15 sections (3.8.1-3.8.15), default anatomy mapping with nine core sections: 3.8.2
  Proxy (file, function, runtime), 3.8.3 matcher, 3.8.4 `next`/rewrite/redirect/respond,
  3.8.5 request headers and cookies, 3.8.6 order, prefetch, Server Actions and cost,
  3.8.7 what Proxy deliberately does not run (`use cache`, `use server`, `fetch` caching),
  3.8.8 authentication and the optimistic check, 3.8.9 Proxy is not the authorisation
  boundary, 3.8.10 multi-tenant routing; one guided lab (3.8.11, not two: the lab is
  one proxy file, one stub and one layout, and the saved words go to the core
  sections), clinic 3.8.12, exercises 3.8.13, interview and quiz combined in 3.8.14,
  summary and answer key combined in 3.8.15 (the 3.7 shape). Budget 6,890 prose words,
  +10% section ceilings, hard cap 7,000. The Part plan budget for 3.8 is raised from
  6,400 to 6,890 (+7.7%, inside the 10% rule).
- Terms owned as in the Part plan: Proxy (Next.js) and `proxy.ts`, matcher,
  `NextResponse.redirect`/`rewrite`, optimistic check, multi-tenant routing. The glossary
  already has `Proxy` for the JavaScript object (1.3.7), so the new row is `Proxy
  (Next.js)`. Added to the Part plan table (no glossary rows existed): `forwarded request
  header` (3.8.5), `authentication` and `authorisation` (3.8.8, one plain sentence each,
  depth in Chapters 8.6, 8.8 and 8.10), `session` and `session stub` (3.8.8), `secure
  check` (3.8.8), `tenant`, `multi-tenancy`, `tenant resolution` (3.8.10).
- Verified on Next.js 16.4.6 (scratch copy of web-next, `next build` and `next start`,
  curl, one Chrome 158 run; 16 numbered facts in course/plans/chapter-3.8.md),
  surprises: (1) `middleware.ts` still builds with a deprecation warning, both files fail
  the build, `proxy.ts` exporting `middleware()` fails, and `src/proxy.ts` beside a
  root `app/` is silently ignored; (2) `config.runtime` of any value fails the build
  (Node.js only); (3) the shipped doc says an exact matcher pattern also matches
  sub-paths, but `matcher: "/backoffice"` did not run for `/backoffice/publish`
  (reported as an observation, docs differ); (4) `NextResponse.next({ headers })` put the
  header on the client response and the page also read it (docs say client only; teach
  `request: { headers }`); (5) a rewrite without the `request` option loses forwarded
  headers; (6) `nextUrl.hostname` ignores the `Host` header (`localhost`), so subdomain
  tenancy reads `headers.get("host")`; (7) with Cache Components, a layout-only
  `redirect()` gate answers `200` with a meta refresh, the page still runs and its
  output is in the streamed payload sent to the anonymous client; (8) a real bypass: an
  action guarded only by a `/backoffice` prefix ran with no cookie when posted to
  `/staff/orders`, a second page of the same route group that imports it; (9) `"use
  cache"`, `"use server"` and `fetch` cache options have no effect in Proxy (counters
  1,2,3,4, no error); (10) Proxy runs for prefetches and Server Action `POST`s and cannot
  tell a prefetch (RSC headers and `_rsc` are stripped); a 150 ms proxy slowed a
  prerendered `HIT` route from 4 ms to 155 ms.
- Deviations from the Part plan lab row 3.8: matcher is the negative-lookahead form
  instead of `/_shop/:path*` (no `/_shop` URL exists, route groups are not in URLs) with
  the narrow forms taught on a fixture; header is `Idempotency-Key` (2026-12-11
  decision); `src/auth/session.ts` holds the pure token lookup, `getSession()` and
  `getTenant()` stay in `src/shop/session.ts`, and `getTenant()` now reads `x-tenant-id`
  (a behaviour change to a 3.6 file; earlier probes that browse `/backoffice` without a
  cookie are re-run in the lab and get a one-line pointer, old outputs are not
  rewritten); extra files `src/auth/rules.ts` and a static `app/sign-in/page.tsx`
  (no form, no `next` parameter); tests `web-next/test/proxy.test.mts`.
- Outline gets the 15-section list for 3.8; progress.md status of 3.8 is "planned" and
  "Next:" stays 3.8.1.

## 2026-12-11 — Section 3.8.2 (Proxy file, function, runtime)

- Fixture `examples/3.8/proxy-app/` is shared by 3.8.2 to 3.8.10 (pages `/`, `/catalog`,
  `/sign-in`, route `/api/health`; later sections add `/who`, `/api/echo`, `/api/hit` and
  their variants). `examples/3.8/probe-lib.sh` is a copy of the 3.7 helper; later 3.8
  probes extend it. The probe takes a case name (`bash probe-proxy.sh log`), and each
  book block is one case; the saved file holds all nine, run twice and identical.
- Progress and timing lines of `next build` are not printed; the printed `$` lines are
  the exact filters used (`sed`, `fold -s -w 88` for 90-column blocks).
- Observation wording for later sections: the edge-runtime build error on 16.4.6 reads
  "Next.js can't recognize the exported `config` field in route. Proxy does not support
  Edge runtime."; `runtime: "nodejs"` reads "Route segment config is not allowed in Proxy
  file ... Proxy always runs on Node.js runtime."
- `src/proxy.ts` with `src/app` was not run (only the root `app/` plus `src/proxy.ts`).


## 2026-12-11 — Section 3.8.3 (matcher)

- The matcher probe adds pages and a public image by explicit `cp` lines (and removes
  them in a trap), so the fixture's route table, pasted in 3.8.2, stays unchanged. Probe
  port 3282; `bash examples/3.8/proxy-app/probe-matcher.sh [table|forms|inline]`.
- Exact-pattern observation recorded as run: `"/backoffice"` did not run Proxy for
  `/backoffice/publish` on 16.4.6, against the shipped `proxy.md` source-pattern rule 5.
  The section reports both and picks no side; later sections use `/backoffice/:path*` or
  an in-code prefix check (`variants/inline.ts`).
- `/_next/image` needs an allowed width: `w=16` returns `400` on 16.4.6, the probe uses
  `w=32`.

## 2026-12-12 — Section 3.8.4 (answering: next, rewrite, redirect, respond)

- One variant (`answers.ts`) holds all four answers behind a five-path matcher; the
  guard checks only that a `session` cookie exists (the optimistic check of 3.8.8) and
  redirects with `302` on purpose. Probe port 3283; `bash examples/3.8/proxy-app/
  probe-answers.sh [rewrite|redirect|guard|respond|loop|browser|browser-loop]`; the
  two browser cases need `PLAYWRIGHT_DIR` (used `/opt/node-tools/node_modules/playwright`)
  and print Chrome 158 results to `examples/3.8/answers-browser-output.txt`.
- The redirect-loop pitfall now has a Chrome 158 run as well as curl: `page.goto` failed
  with `net::ERR_TOO_MANY_REDIRECTS` (the plan listed it as not run).
- `/api/echo` (handler logs to `handler.log`) lives in `variants/api/echo/` and is copied
  in by the probe; 3.8.5 may reuse it. `308` was not run and is flagged in the box.


## 2026-12-12 — Section 3.8.5 (passing data on: forwarded request headers and cookies)

- Fixture additions: `variants/tenant.ts`, `wrong.ts`, `rewrite.ts`, `host.ts`,
  `variants/pages/{who,nosusp}`, `variants/api/{tenant,host}`; `api/tenant` is copied
  twice (as `api/open` too) so one handler shows a route inside and one outside the
  matcher. Probe port 3285, `bash examples/3.8/proxy-app/probe-headers.sh [read|spoof|
  cookie|wrong|rewrite|nosusp|host]`; long pipelines are printed on two lines with a
  backslash, as a reader would type them, to keep code lines at 90 characters.
- The `/who` page prints `tenant=<x-tenant-id> seen=<cookie>`; `/api/hit` was not added
  (not needed here; 3.8.7 must add it and make the route dynamic, because a plain
  `GET` counter could be prerendered).
- The hostname fact (plan fact 15) is taught briefly here with one run; 3.8.10 owns
  subdomain resolution and should cite it instead of re-teaching it.

## 2026-12-12 — Section 3.8.6 (order, prefetch, Server Actions and cost)

- Order is shown with a config `redirects`/`rewrites` variant copied over `next.config.ts`
  by an explicit `cp` line; `probe-order.sh` backs up and restores the original config.
  The prefetch and action cases share `variants/watch.ts` and the `/note` page (form with
  a Server Action); the cost case uses one build: `slow.ts` matches only `/catalog`, and
  the unmatched `/api/health` is the baseline. Probe port 3286.
- Prefetch observation (Chrome 158, `next start`): the browser sent `rsc`,
  `next-router-prefetch` and `_rsc`; Proxy saw `null` for both headers and no query.
  Request counts vary, so the section prints unique shapes and says so.
- `/api/hit` was not added (no section so far needs it; 3.8.7 must still add it, dynamic).

## 2026-12-12 — Section 3.8.7 (what Proxy does not run)

- `/api/hit` lives in `variants/api/hit/` (dynamic through `await connection()`, counts per `via` query value); `variants/api/hit-plain/` is the frozen contrast (a plain `GET` counter is prerendered: `○`, same count on every request). Probe port 3287, `bash examples/3.8/proxy-app/probe-directives.sh [route|proxy]`.
- The directives are tested inline in `proxy.ts` (not imported from a module, as the plan's scratch run did); the box says directive modules imported into Proxy were not re-run. The shipped warning against shared modules or globals between Proxy and the app is cited, not tested.
- Wording: the plan's "deliberately does not run" is kept as the section title; the text says the docs state "no effect" and give only the missing directive transform as the reason, and claims no design intent. New glossary row: `directive transform` (3.8.7).


## 2026-12-12 — Section 3.8.8 (authentication and the optimistic check)

- The optimistic check is presence plus shape of the `session` cookie (`isWellFormed`),
  never a lookup, so a forged value passes (`-b session=anything` reached `/backoffice`
  with `200`). This replaces the plan's "a forged token (302)" run: the unit test shows
  `decide` allowing `anything` while `sessionFromToken` returns `null`; the real refusal
  is 3.8.9's. `tok-ana` and `tok-bo` stay fixtures (3.6.7).
- `decide(pathname, token, guarded = isProtected)` returns early for `/sign-in`, so the
  loop of 3.8.4 cannot return even when `guarded` covers every path (`auth-all.ts`, run).
  The loop itself is not re-run here; 3.8.4 owns it.
- Fixture tests run with plain `node --test` (`.ts` imports, `allowImportingTsExtensions`
  in `proxy-app/tsconfig.json`); the 3.8.11 lab keeps extensionless imports and `tsx`
  inside `web-next` (TS5097 there), so its writer must not copy the fixture's imports.
- The layout-only gate fixture (`variants/pages/gated/`) answers the question 3.8.1 posed:
  `200`, meta refresh, the page ran, its total was in the body. 3.8.9 may reuse it.

## 2026-12-12 — Section 3.8.9 (Proxy is not the authorisation boundary)

- The bypass is a `curl` POST with the Action ID and `[]` (header `Content-Type:
  text/plain;charset=UTF-8`, as a browser form sends); a form-encoded body gave `404`
  and no body gave `500`, so the printed command includes both. No browser run.
- The fixed action throws `Refused(401|403)` from `src/auth/dal.ts`; the client sees HTTP
  `500` and the status is in the server log. A returned status object cannot be a
  `<form action>` (TS2322), so the 3.6.7 result form is not used here. The Route Handler
  and matcher-fix runs of the plan are not repeated (cross-references only).
- `jq` reads the Action ID in the probe (present in this container); said in the box.
- Reconciled 3.1.10 ("request path"): one sentence in 3.8.9, no edit to 3.1.10.

## 2026-12-12 — Section 3.8.10 (multi-tenant routing)

- The three resolvers live in one pure file, `src/auth/tenant.ts` (fixture; the 3.8.11
  lab keeps its own `resolveTenant(cookieValue)` and must not copy the `.ts` import
  extensions). Precedence in the fixture is host, path, cookie, `public`; a name pattern
  (`^[a-z][a-z0-9-]{0,30}$`) rejects odd host or path text. Only `localhost` is accepted
  as the base domain.
- `Host` is set by `curl -H 'Host: acme.localhost:PORT'`, not `--resolve`. The
  routing-versus-authorisation runs use a handler (`variants/api/tenant-data`), not a
  Server Action. Port 3290, `bash examples/3.8/proxy-app/probe-tenant.sh`.
- The comparison table of the plan became one prose paragraph (trade-offs reasoned, not
  run; the box says so). SEO is not claimed (Chapter 3.9 owns it).

## 2026-12-12 — Section 3.8.11 (guided lab: Proxy, session stub and backoffice)

- The lab's proxy checks the session cookie by shape only (`isWellFormed`, as 3.8.8's
  optimistic check), not with `sessionFromToken`, so a forged cookie passes Proxy and is
  stopped by the layout `Gate`. `rejectsWrite` covers `POST`, `PUT`, `PATCH` and `DELETE`
  as the plan says; exercise 3.8.13(d) must start from a lab-shaped rule that does not
  already include `DELETE` (use a separate starter under `examples/3.8/exercises/`).
- The 401 design of 3.7.11 stays: the handler answers an empty `401` (and its own `403`);
  Proxy leaves `/api` alone for sessions. 3.7.11 and 3.7.8 got one-sentence edits.
- Earlier behaviour: `getTenant()` reads `x-tenant-id` (Proxy); `CurrentTenant.tsx`
  (the badge) still reads the cookie directly and was not changed. The 3.7 `bff` and
  `draft` probes copy `session.ts`, so they also copy `src/auth/session.ts` now.
- Test titles carry the prefixes `rules:` and `proxy:` so `gates.sh` can show them with
  one `grep`.


## 2026-12-12 — Section 3.8.12 (clinic: gaps, loops, lost headers)

- Six mistakes, not the plan's seven: `headers()` outside `<Suspense>` (build error) and
  the spoofed `x-tenant-id` are one-sentence pointers to 3.8.5 (already run there); the
  bypass is a pointer to 3.8.9 after re-running its probe and diffing against the saved
  output. The heading is the outline title (Common mistakes and debugging clinic).
- The clinic probe reuses the fixture variants (`loop`, `auth-all`, `rewrite`, `slow`,
  `auth`, `log`) and adds one, `variants/gap.ts` (the 3.8.8 guard behind
  `matcher: "/backoffice"`). Defines one term, "fails open".
- Known hazard, not fixed here: `probe-proxy.sh` removes `src` on reset, which would
  delete the tracked `proxy-app/src/auth`; the chapter reviewer should change it to
  `src/proxy.ts` (and re-run 3.8.2's `src` case, whose `mkdir src` then needs `mkdir -p`).

## 2026-12-12 — Section 3.8.13 (exercises)

- Exercise (d) starts from its own `ex-writes.mts` (the lab's `rejectsWrite` without
  `DELETE`), as the 3.8.11 entry required. Exercise (b) tests a small model of the
  matcher (`runsProxy`), not a build; the section's box says so. Exercise (e) is a real
  build: `examples/3.8/exercises/ex-gap/probe-gap.sh [proxy-file]` (port 3293) uses the
  3.8.9 unsafe-action pages of `proxy-app`; the starter `proxy.ts` guards only
  `/backoffice`, so `/staff/orders` ran the action.
- No tsconfig glob was added: the starters are `.mts` files already covered by
  `examples/tsconfig.json` (`**/*.mts`); the `.ts` proxy files under `ex-gap/` import
  `next/server` and are not type-checked, like the `proxy-app/variants`.
- `probe-proxy.sh` reset fixed (removes `src/proxy.ts`, not `src`; `mkdir -p src`).
  The saved `proxy-probe-output.txt` and 3.8.2 still print `$ mkdir src` for the `src`
  case; the rest of that case's output is identical. Left for the chapter reviewer.

## 2026-12-12 Section 3.8.14 intended answers (for the 3.8.15 writer)

Questions only in 3.8.14 (about 420 words, plan 540). Intended answers, with support:

Interview
1. 16.0.0 renamed Middleware to Proxy, file `proxy.ts`, export `proxy` (or default), Node.js
   only; route table still prints `ƒ Proxy (Middleware)`. `middleware.ts` builds with a
   deprecation warning; both files fail the build ("Both middleware file ... and proxy
   file ... are detected"). 3.8.2.
2. Project root beside `app/`; `src/proxy.ts` beside `app/` builds, is ignored: no `Proxy`
   line in the table, no log, `200`. 3.8.2.
3. Always Node.js: `config.runtime` (even "nodejs") fails the build; `node:fs` works;
   not run during `next build`. `"use cache"`, `"use server"` and `fetch` cache options
   have no effect: counters 1,2,3,4, manifest `node: {}`, fetch hits 1..4. 3.8.2, 3.8.7.
4. Anyone (`/backoffice` did not run Proxy for `/backoffice/publish` on 16.4.6; docs
   differ); log shows no line; fix `/backoffice/:path*` or an inline path check. 3.8.3.
5. Proxy does not run, so every check there is skipped: fails open. A client-sent
   `x-tenant-id: globex` reached `/api/open` unchanged. 3.8.3, 3.8.5, 3.8.9.
6. Rewrite: `200`, no `Location`, URL unchanged; redirect: `3xx` (default `307`) plus
   `Location`, address bar changes. Config `redirects` answer first, Proxy never saw
   `/go`; rewrites run after Proxy, which sees the original path. 3.8.4, 3.8.6.
7. Copy headers, `set` `x-tenant-id` (overwrites a client value), pass
   `NextResponse.next({ request: { headers } })`; matcher must cover every reader. A
   rewrite without `request` lost it (`tenant=none`); with it `acme`. `next({ headers })`
   leaked it to the client. 3.8.5.
8. Anyone can type a cookie; `session=anything` got `200`; `decide` passes it,
   `sessionFromToken` returns null. Optimistic = shape only, no lookup, in Proxy; secure =
   store lookup next to the data (`requireStaff`). 3.8.8, 3.8.9.
9. `200 OK` with `<meta http-equiv="refresh" ... /sign-in>`, the page ran
   (`BACKOFFICE-PAGE-RAN` once) and `secret-total 4242` is in the body (twice). With Proxy
   in front: `302`, no page run, 0 matches. 3.8.8.
10. Guard on `/backoffice` only; `/staff/orders` in the same route group imports the
    action; POST with Action ID: `302 /sign-in` vs `200` and `WIPE-ACTION-RAN`. Fix: check
    in the action (`requireStaff`, DAL), keep the proxy; test: post the ID to every
    importing page. Also add the prefix in the lab. 3.8.9, 3.8.11.
11. Every matched request pays: `0.155 s` vs `0.003 s` with a 150 ms wait, `HIT`
    unchanged. No: `rsc`, `next-router-prefetch` are `null`, no `_rsc`; so no side
    effects, no database call, narrow matcher. 3.8.6.
12. Subdomain: `Host` (not `nextUrl.hostname`), separate origins, needs wildcard DNS and
    TLS; path prefix: rewrite keeping the header, no DNS, shared origin; cookie: one URL
    for all, a link opens the sender's tenant. It says which tenant was asked for, not who
    asks; handler compares `session.tenant` (`403 wrong tenant`, `401` without session).
    3.8.10.

Quiz
1. No `ƒ Proxy (Middleware)` line; `200`, no log. 3.8.2.
2. `1, 2, 3, 4`; the manifest `"node": {}` and `"edge": {}` (nothing registered). 3.8.7.
3. `/backoffice/publish` `200/0` and `200/1`; `/backoffice/` `308/0` both; `/backoffice2`
   `404/0` both. 3.8.3.
4. `/catalog/x`: no; `/api/health`: yes; with the header: no (log only `GET /catalog` and
   `GET /api/health` for the two matched ones). 3.8.3.
5. `/lost` `tenant=none`; `/kept` `tenant=acme`. 3.8.5.
6. `/api/tenant` `{"tenant":"public"}` (no cookie, overwritten); `/api/open`
   `{"tenant":"globex"}`. 3.8.5.
7. `/backoffice/danger` `302` to `/sign-in`, no `action.log`; `/staff/orders` `200`,
   `action.log` holds `WIPE-ACTION-RAN`. 3.8.9.
8. `500` to the client; server log `refused 403`; no `action.log`. 3.8.9.
9. `403`, `{"error":"wrong tenant"}`. 3.8.10.

## 2026-12-12 Section 3.8.15 written

Answer key copied from the 3.8.14 intended-answers block after checking each answer
against its cited section (3.8.2 to 3.8.10); no answer needed correcting. Wording changes
only: interview Q4 names the shipped `proxy.md` and the 16.4.6 run side by side and picks
none (as 3.8.3 does); quiz Q4 drops the muddled log parenthesis; Q9 adds why (host wins).
Exercise solutions: the cheat sheet is a `text` block, not a list (3.6 review L-13);
short solutions are shown whole, `ex-matcher.mts` and `ex-gap/proxy.ts` as excerpts that
cite the file. Chapter 3.8 status set to drafted (review next).

## 2026-12-12 — Chapter 3.8 review resolution (reviews/chapter-3.8.md)

All 32 findings handled; the four author-decision items were delegated, defaults taken:

1. Closed chapters: edited for wording and pointers only, no re-runs, saved outputs
   untouched (3.1.10 pointer, 3.2.13 cheat-sheet comment, 3.6.10/3.6.11 pointers). Reason:
   the 3.7 review set the same precedent and the alternative leaves a wrong comment.
2. Exercise 5: `SECURE=1` second part added. `probe-gap.sh [proxy [actions]]` posts as
   `session=tok-bo` (passes Proxy's shape check) and exits 0 only if the action never ran;
   `ex-gap/actions.ts` is the starter, `solutions/ex-gap/actions.ts` calls `requireStaff`.
   A fixed proxy alone now fails (action ran twice); both fixes pass. Exercise 4's
   starter also drops `PUT` (starter tests now 11 of 23 pass; solutions 23 of 23).
3. Word budget: 3.8.3 ceiling raised to 530 (matcher loop and pattern-builder text);
   trims in 3.8.1, 3.8.2, 3.8.6, 3.8.11, 3.8.12, 3.8.15 and the 3.8.15 caveat list merged
   into one paragraph. Chapter 3.8 ends at 6,998 (cap 7,000); Chapter 3.6 trimmed to 6,998.
4. M-12: not investigated further; 3.8.11 and 3.6.10 say the route the blocking-prerender
   error names can differ between runs (`/_not-found` or `/cart`).

Other decisions: M-4 explanation uses `getMiddlewareMatchers` (internal function, labelled
not public API; re-run here, every cell reproduced). `fails open` is defined in 3.8.9, the
section that teaches it. 3.8.2 states that only the first `$ bash` line of a probe block is
typed. Browser scripts read `CHROME_PATH` (default unchanged). L-7 (answer-key bullet share)
is met by merging the caveats; L-14 (typecheck coverage of `.ts` fixtures) is the same
accepted limitation as Chapter 3.7: no change.

## 2026-12-12 — Chapter 3.9 plan (course/plans/chapter-3.9.md, approved automatically)

Section list (15, budget 6,660 prose words, Part plan 6,400, +4.1%, inside the 10% rule;
hard cap 7,000): 3.9.1 why this matters (300); 3.9.2 metadata API (480); 3.9.3 streaming
metadata and Cache Components (440); 3.9.4 Open Graph and `opengraph-image` (420); 3.9.5
`robots.ts`, `sitemap.ts`, canonical URL, JSON-LD (470); 3.9.6 `next/image` (520); 3.9.7
image allow-lists, qualities, local IPs (440); 3.9.8 `next/font` (430); 3.9.9
internationalization (480); 3.9.10 guided lab A, metadata and SEO files (480); 3.9.11
guided lab B, image, font and messages (480); 3.9.12 clinic (300); 3.9.13 exercises (200);
3.9.14 interview (12) and quiz (9), questions only (500); 3.9.15 summary, cheat sheet,
answer key (720). Deviation from the default mapping: eight core sections and two short
labs (3.8 had nine and one), because the chapter has five technologies and the lab splits
into head and search files, then assets.

1. next-intl (the open question of Part plan section 9): named only, not installed.
   `npm install next-intl --dry-run` on 2026-12-12 added 28 packages and warned of two
   packages with install scripts (`@parcel/watcher`, `@swc/core`); version 4.17.2, peers
   cover Next 16 and React 19. It brings a `next.config` plugin and routing conventions
   that collide with the 3.8 `proxy.ts` matcher and the 3.5.7 blocking-prerender rule, and
   the lab need is two JSON files and a 40-line lookup. The lab uses `src/i18n/en.json`,
   `ja.json`, a pure `messages.ts` and a `getLocale()` read in `<Suspense>`.
2. The `[lang]` root-parameter pattern (`next/root-params`, shipped guide) was run in a
   fixture (`/en` and `/ja` prerendered, `/fr` 404, `<html lang>` per locale) and is taught
   there; it is not applied to `web-next` because every route, the proxy guards and the
   3.1 to 3.8 outputs would move. The lab keeps `<html lang="en">` and says so.
3. Lab font is `next/font/local` (Inter latin woff2 committed, SIL OFL licence file
   beside it), not `next/font/google`, although the Part plan row said one Google font.
   Google fonts were reachable here (fonts.googleapis.com, fonts.gstatic.com; nextjs.org
   answered 403) and the Google form is taught and run in a fixture, with the real failure
   text from a build with a dead `HTTPS_PROXY`. Reason: every `next build` would need the
   internet, which breaks offline CI and the Chapter 3.11 Docker build.
4. The lab sitemap is dynamic (`await connection()`): the static form is frozen at build
   and misses products published later (3.6.11).
5. Terms added to the Part plan table (taught only in 3.9): `metadataBase`,
   `title.template`, streaming metadata, HTML-limited bot, Open Graph, `ImageResponse`,
   file-based metadata, canonical URL, structured data (JSON-LD), image optimizer, `srcset`
   and `sizes`, `fill` and `preload` (the props), `qualities`, SSRF (one paragraph, depth in
   Chapter 8.5), fallback font adjustment, localization, message catalogue,
   `Accept-Language`; `locale` gets its first glossary row in 3.9.9.
6. Ports for 3.9 probes start at 3381. Scratch runs left no server running.
7. 2026-12-12, Section 3.9.2: the `meta-app` fixture (`examples/3.9/meta-app/`) has no
   `layout.tsx` and no `generateMetadata`-bearing page committed; the probe copies
   `variants/layout-*.tsx` and `variants/page-*.tsx` in by explicit `cp` lines and
   restores `variants/page-plain.tsx` on exit. Variants import the product list through
   the `@/src/products` alias so they type-check in `variants/` and in `app/`. A
   `loading.tsx` under `app/catalog/` is part of the fixture (3.5.7 blocking prerender).
   Tags are picked out with `grep -o`, not read as `<head>`, because placement is 3.9.3.
8. 2026-12-12, Section 3.9.3: the Cache Components `generateMetadata` runs use a new fixture page `app/about/page.tsx` copied from `variants/about-*.tsx` (probe `probe-streaming.sh`, port 3382; reset removes `app/about`). The `web-next` observation of chapter-plan fact 3 is shown on the fixture (`layout-hole.tsx`) and the lab build is left to 3.9.10. The `"use cache"` fix is run on a title with no request data.
9. 2026-12-12, Section 3.9.4: probe `probe-og.sh` (port 3383) with new variants in `examples/3.9/meta-app/variants/` (`layout-base` adds `metadataBase`, `page-og`, `og-image`, `og-image-broken` with a `<div>` of two spans and no flex, `og-image-fixed`). The `og:image` URL on 16.4.6 is `.../opengraph-image?<hash>` with no path suffix and the bare path answers 200; the chapter plan (facts 4 and 5) said suffix `-14t1q6` and 404. The section prints the run and says the query hash varies; later sections must not repeat the plan's suffix. `twitter` cards not run; canonical left to 3.9.5.
10. 2026-12-12, Section 3.9.5: probe `probe-seo.sh` (port 3384) with new variants `robots.ts`, `sitemap-static.ts`, `sitemap-dynamic.ts`, `page-seo.tsx` in `examples/3.9/meta-app/variants/`. The sitemap reads SKUs from `data/published.txt` through `src/published.ts` so the frozen-at-build trap can be shown by appending a line after the build (the fixture's `getProduct` list is fixed). The JSON-LD escaper is `src/jsonLd.ts`, run by `examples/3.9/jsonld-demo.mts` on a name with `</script>`. Canonical rendering from plan fact 4 shown here. Chapter plan facts 6 and 7 reproduced as stated; no proxy in the fixture.
11. 2026-12-12, Section 3.9.6: fixture `examples/3.9/image-app/` (probe `probe-image.sh`, port 3385, output `examples/3.9/image-probe-output.txt`). Chapter plan facts 8 and 9 reproduced in shape (8, 15 and 2 `srcset` entries, MISS then HIT, headers, `formats` behaviour); byte counts replaced because the lab gradient differs (webp 1,002, avif 529, jpeg 2,815 at `w=640`; source 52,271). Optimizer requests use an `Accept` header set by curl; no browser. Shipped `image.md` says `width` and `height` are required for a string `src` (line 108); the run rendered without them and the section reports both. `fill` without a positioned parent, `unoptimized` and `next dev` not run. `LCP` is not defined in 3.9.6 (the glossary has no row; Chapter 3.10 owns it), layout shift is a one-clause forward reference.
12. 2026-12-12, Section 3.9.7: probe `probe-allow.sh` (port 3386, fixture image server on `127.0.0.1:3387`) with variants `config-local`, `config-remote`, `config-remote-ip`, `page-remote` in `examples/3.9/image-app/variants/`. Chapter plan facts 10 and 11 reproduced in shape; one difference: under the default config (no `localPatterns`) `/favicon.ico` answers `404`, not `400`, because every local path is allowed; the `400` appears only with `localPatterns` (the plan only stated the second). The 400 text is `"url" parameter is not allowed` for both a pattern miss and a private-address refusal (observed). Error bodies print an empty content type (`400 `) via `ask.sh`. Shipped `image.md` says an out-of-list `quality` prop is coerced to the closest allowed value, while a hand-written `q=80` URL gets `400`; not run for the prop, the section only teaches the URL.
13. 2026-12-12, Section 3.9.8: fixture `examples/3.9/font-app/` with `variants/layout-google.tsx` and `layout-local.tsx`, probe `probe-font.sh` (port 3388). The committed woff2 and its OFL licence text sit under the fixture's `src/fonts/` (the lab repeats them under `web-next/src/fonts/`; 3.9.11 owns that copy). The Google run is dated 2026-12-12 and the dead-proxy failure is shown with both proxy variables set to a closed port. Chapter plan facts 12 and 13 reproduced exactly. The chapter plan said the preload is a `Link` header and the shipped docs say a head tag: the section reports both. Glossary rows for `next/font`, `font-display`, font subsetting and fallback font adjustment added; self-hosting, `@font-face` and variable font are defined inline without rows.
14. 2026-12-12, Section 3.9.9: fixture `examples/3.9/i18n-app/` (probe `probe-i18n.sh`, port 3389; `probe-nextintl.sh`). Chapter plan fact 14 reproduced (`/en` and `/ja` prerendered, `/fr` 404); added runs: `/` is 404 and `Accept-Language` is ignored on `/en`, and a `cookies()` read in the `[lang]` root layout fails the build (the 3.5.7 rule). Locale negotiation in Proxy is named from the shipped guide and not run. The pure `messages.ts` in the fixture (`isLocale`, `t`, `pickLocale`) is the model for the lab's `web-next/src/i18n/messages.ts` (3.9.11 owns that copy). The next-intl dry run is re-run in a scratch copy with the installed tree hard-linked: 28 packages added, two install scripts, 4.17.2; in a manifest-only copy it prints 56 (it counts next and react), so the section quotes the 28 run with its command. Glossary: `root parameter` added as a sixth row beside the five planned.
15. 2026-12-12, Section 3.9.10: lab A written on `web-next` with probe `examples/3.9/lab/probe-lab-a.sh` (port 3391). Build, route table and curl matrix reproduce plan facts 2, 4, 5 and 6 (title `Green tea | Acme Orders`, absolute canonical and `og:image`, `○ /robots.txt`, `ƒ /sitemap.xml`, `ƒ /catalog/[sku]/opengraph-image-14t1q6`; `/catalog/[sku]` stays `◐`, no blocking-prerender error). The seventh test (`proxy()` returns 200 and no `location` for `/robots.txt`, `/sitemap.xml` and the card path) was added to record the 3.8 proxy check; the proxy passes these routes through and alters nothing visible, so the matcher is unchanged. JSON-LD has `name` and `sku` only (no `offers`: the app has no currency). Only Section 3.8.11 got a pointer to the new route-table lines; earlier labs keep their own day's state.
16. 2026-12-12, Section 3.9.11: lab B on `web-next` with probe `examples/3.9/lab/probe-lab-b.sh` (port 3392). `pickLocale(cookie, acceptLanguage)` takes both inputs (plan: cookie rule in `getLocale`) so the cookie rule is testable; `Details` inside the existing `<Suspense>` renders price label and availability label, and the fallback stays English (a fallback cannot read the request); the plan's "availability fallback" is read that way. Route table unchanged from 3.9.10 (build passes, no blocking-prerender error). The proxy lets `/products/*.jpg` through and excludes `_next/image` (3.8.3); bytes are identical with a forged `x-tenant-id`. `<html lang>` stays `en`. Chapter plan fact 9 (2,204 bytes) is replaced by this lab's own 1,002 (different gradient, as 3.9.6). Glossary: no rows.
17. 2026-12-12, Section 3.9.12: clinic has five re-run cases (nobase, flex, sitemap, blocked, quality) in one probe `examples/3.9/clinic/probe-clinic.sh` that drives the fixtures of 3.9.3-3.9.7 by explicit `cp`; the font-offline, `sizes`, `dangerouslyAllowLocalIP` and merge cases stay pointers to the sections that ran them. `ask.sh` takes `ASK_PORT` so a second probe can use its own port. New variant `config-q80.ts` is the fix for the refused quality.
18. 2026-12-12, Section 3.9.13: five exercises are pure `node --test` files and the sixth is a build probe (`ex-allow/probe-allow.sh`, port 3395) over `examples/3.9/image-app`; the sizes test renders real `next/image` through `createRequire` pointing at the image-app fixture, so no new dependency under `examples/`. Starters use local types instead of `next`'s `Metadata`/`MetadataRoute`.

## 2026-12-12 Section 3.9.14 intended answers (for the 3.9.15 writer)

Questions only in 3.9.14 (about 421 prose words, plan 500). Intended answers, with support;
all outputs are the ones printed in the cited sections (Next.js 16.4.6, Node.js 26.14.0,
`next build` then `next start`, curl, `User-Agent` strings only, no real crawler).

Interview
1. Static `metadata` where the text needs no data (no per-request call); `generateMetadata`
   (async, gets `params` and `searchParams` as promises plus `parent`) where it does; both
   in one file fail the build (`"metadata" and "generateMetadata" cannot be exported at the
   same time`). Follow-up: objects merge shallowly; the page's `openGraph` replaced the
   layout's, so `og:site_name` was gone on `/catalog/tea-01` but present on `/`. 3.9.2.
2. Plain curl and `Googlebot/2.1`: after `</head>` (inside `<body>`, `x-nextjs-postponed:
   1`); `facebookexternalhit/1.1`: inside `<head>`. HTML-limited bot: a client whose
   `User-Agent` matches the shipped list and cannot run JavaScript; Next.js waits and puts
   the tags in `<head>`. Not tested: any real crawler or browser; the shipped docs say
   Googlebot runs JavaScript; `htmlLimitedBots` named, not run. 3.9.3.
3. `Route "/about": Next.js encountered uncached or runtime data in
   `generateMetadata()``; fixes `[static]` static `metadata`, `[cache]` `"use cache"` (not
   for `connection()`), `[dynamic]` a marker calling `await connection()` inside
   `<Suspense>`. `web-next` builds without it because its root layout already has a dynamic
   hole (the `hole` run, `◐ /about`), so the page was not otherwise fully prerenderable.
   3.9.3.
4. Relative URLs need an absolute origin; without `metadataBase` the `og:image` was
   `http://localhost:3383/catalog/tea-01/opengraph-image?...` plus a one-line warning, which
   no preview reader can reach; with `new URL("https://shop.example.com")` it was the shop
   origin. Two children without `display: "flex"`: `curl` prints `000` (connection closed),
   log `failed to pipe response` with the cause `Expected <div> to have explicit "display:
   flex" ...`; with `flex` it answers `200 image/png`. 3.9.4.
5. No: the file is public text that names the paths (anyone with `curl` reads them); the
   secure check is 3.8.9. A static `sitemap.ts` is `○`, computed at build: `tea-03` appended
   afterwards was absent (four `<loc>`); `await connection()` first makes it `ƒ` and the next
   request lists five. 3.9.5.
6. `fill` with no `sizes`: `100vw`, eight `deviceSizes`; `sizes="480px"`: fifteen widths
   (seven `imageSizes` added); `width={300} height={188}`: `384 1x, 640 2x`, `src` `w=640`
   and the attributes reserve the box. `preload` adds `<link rel="preload" as="image">` with
   `imageSrcSet` and `imageSizes`; the `<img>` has no `loading` attribute. Use it on one
   image. 3.9.6.
7. The optimizer fetches a URL and returns bytes, so without lists it is an open proxy and
   the road to SSRF (Chapter 8.5). `localPatterns`, `remotePatterns`, `qualities`,
   `dangerouslyAllowLocalIP`. `example.com` with no pattern: `400` before any fetch. A
   matching pattern for `127.0.0.1:3387` still gave `400 "url" parameter is not allowed`
   with the flag false and `200 image/webp` with `true`; the text is identical to a pattern
   miss, so it does not say which check refused. A fixture, never lab code. 3.9.7.
8. `q=80` is not in `qualities` (default `[75]`); `w=700` is neither a device nor an image
   size; `w=3840` is in `deviceSizes`, and the allow-list does not look at the source width
   (1600). Default `formats` is WebP only: `Accept: image/avif` alone returned
   `image/jpeg` (2,815 bytes); with `formats: ["image/avif", "image/webp"]` the AVIF
   request returned `image/avif`. 3.9.6, 3.9.7.
9. Self-hosting: the visitor's browser never contacts the font host, hashed name,
   `Cache-Control: public, max-age=31536000, immutable`, no `gstatic` in the CSS. Fallback
   adjustment: a second `@font-face` (`Inter Fallback`, `local(Arial)`, `size-adjust:
   107.12%`, `*-override`) so the swap moves little. `next/font/google` fetches at build:
   with a dead proxy the build exits 1 (`Failed to fetch Inter from Google Fonts ...`);
   `next/font/local` built with the proxy closed (one file, no `unicode-range`). 3.9.8.
10. Path: in the link, prerenders `/en` and `/ja`, `/fr` is `404` through `hasLocale` and
    `notFound()`; `hreflang` named, not run. Cookie: invisible in the link and a
    request-time read; `cookies()` in the root layout fails the build (3.5.7,
    `blocking-prerender-dynamic`). `next/root-params` `lang()`: async getter for the
    dynamic segment above the root layout, used for `<html lang>` and the dictionary.
    3.9.9.
11. Named only: `npm install next-intl --dry-run` added 28 packages and removed 1, with two
    install scripts (`@parcel/watcher`, `@swc/core`); peers cover Next 16; it adds plurals,
    ICU message syntax and routing helpers; never installed or run. Decision and reasons in
    the 3.9 plan entry (this file, 2026-12-12). The lab uses two JSON files, `t` (locale,
    then `en`, then the key) and `pickLocale`, keeps `<html lang="en">` and localizes inside
    `<Suspense>` (3.9.11). 3.9.9.
12. By `q`, drops `q=0`, breaks ties by position, default `en`: `"ja-JP,ja;q=0.9,en;q=0.8"`
    `ja`; `"fr-FR,fr;q=0.9"` `en`; `"ja;q=0, en"` `en`; empty and `null` `en`. In the
    fixture nothing negotiates (`/` is `404`, `Accept-Language: ja` on `/en` answers `200`
    unchanged); the guide does it in Proxy with a redirect, not run. 3.9.9.

Quiz
1. Static `metadata` export; `"use cache"` in `generateMetadata()`; a marker with
   `await connection()` inside `<Suspense>`. `[cache]` does not apply to `connection()`.
   3.9.3.
2. Plain curl: after `</head>`; `Googlebot/2.1`: after; `facebookexternalhit/1.1`: before
   (inside `<head>`). 3.9.3.
3. Fifteen against eight; extra `32, 48, 64, 96, 128, 256, 384`. 3.9.6.
4. `384 1x, 640 2x`; `src` `w=640 q=75`. 3.9.6.
5. `q=80`: `400` `"q" parameter (quality) of 80 is not allowed`; `w=700`: `400` `"w"
   parameter (width) of 700 is not allowed`; no `q`: `400` `"q" parameter (quality) is
   required`; `w=3840&q=75`: `200 image/webp`; `?v=2`: `400` `"url" parameter is not
   allowed`. 3.9.7.
6. Four; five. 3.9.5.
7. `http://localhost:3383` (the port of that run); the log holds `metadataBase property in
   metadata export is not set for resolving social open graph or twitter images, using
   "http://localhost:3383"`. 3.9.4.
8. `/favicon.ico`: `400` `"url" parameter is not allowed`; `q=60`: `200 image/webp`;
   `q=80`: `400` `"q" parameter (quality) of 80 is not allowed`. 3.9.7.
9. Flag false: `400`; `true`: `200 image/webp`; `example.com`: `400` in both runs. 3.9.7.

19. 2026-12-12, Section 3.9.15: answers copied from the 3.9.14 intended-answers block after checking each against the cited section's printed run; two were corrected (interview 8, AVIF `Accept` string; interview 11, no plan-only reasons). Wording kept neutral where docs and runs differ (3.9.6 string `src`, 3.9.8 preload `Link` header). Chapter 3.9 status: drafted; chapter review is next (reviews/chapter-3.9.md). Glossary `fill` row aligned to the book text (no `position: absolute` claim).

## 2026-12-12 — Chapter 3.9 review resolution (reviews/chapter-3.9.md)

All 30 findings fixed; the three author-decision items were delegated, defaults taken:

1. Closed chapters: wording and pointers only (3.1.6 sentence, 3.6.10 and 3.6.11
   pointers, 3.8.11 line re-wrap), no re-runs of their probes, saved outputs untouched;
   3.6 stays at 6,998 and 3.8 at 6,997 words. 3.6.10 had no "current" claim, so it
   gained a Chapter 3.9 entry in its where-added chain instead of a replaced number.
2. Lab outputs: `examples/3.9/lab/gates.sh` with `lab-gates-output.txt` (typecheck, seo
   and i18n tests, 293 total, font sha256). 3.9.10 shows the typecheck and `seo:` lines;
   the count (293) is printed in 3.9.11; the 288 is stated as the count at 3.9.10's step.
3. Twitter tags: one sentence in 3.9.4 (Next.js emits `twitter:card` and `twitter:image`
   beside `og:*`; seen in HTML, what X does is untested); clinic shows both matches;
   exercise 1 is "override the generated card fields" (tests unchanged).

Other decisions: M-5 is explained by a run (`probe-og.sh group`: the same file under a
route group `(g)` gets a path suffix and a bare-path `404`; the shipped source comment in
`get-metadata-route.js` says the same), so 3.9.4 and 3.9.10 state it as observed. The
unknown-SKU claim follows Section 3.3.6 (`200` with `noindex`). The lab page no longer
`await`s the synchronous `getProduct`. Ceilings raised: 3.9.4 485, 3.9.6 590, 3.9.15 810;
the chapter ends at 6,985 (cap 7,000). The card hash of the lab changed to
`ded62c11e5c4ddc7` because the comment edit changed the file the hash is built from.


## 2026-12-12 — Chapter 3.10 plan (course/plans/chapter-3.10.md, approved automatically)

Section list (15, budget 6,560 prose words, Part plan 6,400, +2.5%, inside the 10% rule;
hard cap 7,000): 3.10.1 why this matters (280); 3.10.2 Core Web Vitals, field and lab
data (480); 3.10.3 field data, `useReportWebVitals` and `web-vitals` (480); 3.10.4 lab
data, Lighthouse, throttling, noise, budgets (500); 3.10.5 what the first load ships
(460); 3.10.6 LCP, the hero request (460); 3.10.7 CLS, reserve the space (410); 3.10.8
INP, the main thread, yielding, `next/script` (450); 3.10.9 shipping less JavaScript,
islands, `next/dynamic`, prefetch (480); 3.10.10 guided lab A, reporter and baseline
ledger (430); 3.10.11 guided lab B, two reductions and the LCP flow (460); 3.10.12 clinic
(290); 3.10.13 exercises (200); 3.10.14 interview (12) and quiz (9), questions only
(480); 3.10.15 summary, cheat sheet, answer key (700). Same shape as 3.9: eight core
sections, two labs ("measure and record", then "change and re-measure").

1. Lighthouse can run offline here: `npm view lighthouse version` is 13.8.0 (engines node
   `>=22.19`), a temporary-directory install takes 4 s, and `CHROME_PATH=/usr/bin/
   google-chrome npx lighthouse ... --only-categories=performance` runs in about 6 s
   against `next start` on loopback. Decision: the chapter uses real Lighthouse runs
   (not a hand-recorded score), installed per run into `mktemp -d` by the probe, never a
   dependency of `acme-orders` or `web-next`. Both the default `simulate` throttling and
   `--throttling-method=devtools` are reported, because they disagreed: on the product
   page LCP was 1.3 s (devtools) with the 3.9 `preload` and 2.6 s without, while
   `simulate` gave 1.4 to 1.9 s and 1.7 to 1.8 s.
2. The reporter is `useReportWebVitals` from `next/web-vitals` (it ships in Next.js
   16.4.6 and wraps a compiled `web-vitals`), so no dependency is added. The npm package
   `web-vitals` 6.2.3 is named (`onLCP`, `onINP`, `onCLS`, `web-vitals/attribution`) and
   its attribution build is run once from an `npm pack` tarball injected by Playwright,
   because `experimental.webVitalsAttribution` produced `metric.attribution === null`
   on 16.4.6. Thresholds come from the tarball's `src/on*.ts` (LCP 2500/4000 ms, INP
   200/500 ms, CLS 0.1/0.25, FCP 1800/3000 ms, TTFB 800/1800 ms); web.dev and
   developer.chrome.com answered 403, so the 75th-percentile rule and the metric
   definitions are stated as web.dev guidance, not fetched.
3. The Part plan's "LCP 2.8 s to 1.2 s" is a target. Measured: `preload` alone moves the
   product page from 2.6 s to 1.3 s (Lighthouse applied throttling, 3 runs each) and from
   about 950 ms to 475 ms (Playwright CDP throttle, 4 and 5 runs); the Cache Components
   static shell moves it from about 765 ms to 475 ms (Playwright) and from 1.4 s to 1.3 s
   (Lighthouse). The ledger records the measured rows and says whether the target was
   reached; the state with both levers off was not run.
4. Deviations from the Part plan row 3.10 (listed in the chapter plan): the reporter file
   uses `next/web-vitals`; the DevTools hydration view is described and the real
   Playwright request list is pasted; Lighthouse scores are saved runs; "two re-render /
   re-fetch reductions" becomes one re-fetch reduction (`singleFlight` on `LiveCatalog`:
   two clicks gave 2 fetches, now 1), one payload reduction (Zod out of the `/catalog`
   client chunk: -111,957 raw bytes) and one Lighthouse-driven CLS change, because a
   render counter found no wasted re-render to fix (the 2.10 rule). Three small files
   are added beyond the Part plan's creates column: `src/perf/formatMetric.ts`,
   `src/perf/singleFlight.ts`, `src/shop/state.ts`.
5. Facts the plan found that shape the text: `next build` prints no First Load JS column
   in 16.4.6 (sizes come from `.next/static/chunks`; `next analyze --output` works
   offline, Turbopack only); a route with no Client Component of its own still ships
   about 580 KB raw; the product page also downloads the `/catalog` chunks through the
   header `<Link>` prefetch; the PPR page is served with `Cache-Control: private,
   no-cache, no-store`, which Lighthouse reports as blocking the back/forward cache;
   `FOOTER` is the one layout-shift source (0.0021) and Lighthouse reports 0.025 or
   0.002 for it depending on the run; a 300 ms click handler gives INP 312 ms and a
   yield before the work gives 16 ms while still blocking the thread afterwards.
6. Terms added to the Part plan table (taught only in 3.10): layout shift, field data,
   lab data, `useReportWebVitals`, Lighthouse, simulated throttling, applied throttling,
   performance score, JavaScript payload, `next analyze`, LCP element, LCP breakdown, long
   task, yielding, `next/script` strategy, client island, `next/dynamic`. The Part
   plan's "RUM vs Synthetics" is taught as two rows (`RUM`, `synthetic monitoring`).
7. Not verified and not to be taught as fact: `next dev` behaviour, real devices and
   networks, field data, the interactive analyzer, `reactCompiler` in `web-next`,
   `worker` strategy, `sendBeacon` to a real endpoint, why a route is prefetched twice,
   what the extra `other`-typed requests after a double click were, a hand computation
   of a layout-shift value (0.0030 by the formula against 0.0021 observed).
8. Ports for 3.10 probes start at 3481. Scratch runs left no server running.

## 2026-12-12 — Section 3.10.2 (Core Web Vitals, field data and lab data)

- Fixture `examples/3.10/perf-app/` created now (copy of the tracked `web-next` files at
  the 3.9 state, without `test/`; `node_modules` hard-linked with `cp -al`; package name
  `perf-app`); the book's `npm install` sentence for it is in 3.10.2. Shared `examples/3.10/probe-lib.sh` copied from 3.9. Port 3481
  used by `probe-vitals.sh`. Later sections add `variants/` and drivers beside `vitals.mjs`.
- The plan's fact 9 said CLS on the product page was 0.0021 in every Playwright run. Two
  probe runs of `vitals.mjs` gave 0.0251 in 4 of 10 unthrottled runs (0 of 10 throttled);
  those runs also had the larger LCPs (340 to 384 ms). Reported as observed, no cause
  claimed; 3.10.7 re-measures with more runs and must not repeat "always 0.0021".
- Thresholds table dropped from the section to stay inside the word ceiling: the printed
  `thresholds.sh` output carries the same five pairs. `rate()` boundary rule (equal to a
  bound gets the better rating) is the `getRating` source, printed.


## 2026-12-12 — Section 3.10.3 (Field data: `useReportWebVitals` and `web-vitals`)

- Variant files live in `examples/3.10/variants/<name>/` (not `perf-app/variants/` as the
  chapter plan says): `next build` type-checks every `.ts`/`.tsx` under the fixture, and
  the `server-hook` variant must fail. Probes copy them in with explicit `cp` lines and
  restore `app/layout.tsx` and `next.config.ts` on exit. Three probes instead of one
  (`probe-reporter.sh`, `probe-attribution.sh`, `probe-beacon.sh`, port 3482) so each
  output block in the book is one contiguous saved file.
- Plan fact 5 re-run: reporter adds +10,232 raw / +3,451 gzip bytes (gzip by zlib, not
  `gzip -c`; the plan said 3,470). LCP is reported after the first click, not at load;
  INP and CLS are reported when the page is hidden. Headless Chrome here would not hide
  the page, so `reporter.mjs`, `attr.mjs` and `beacon.mjs` set `document.visibilityState`
  and fire `visibilitychange` themselves; the section says so and claims nothing about a
  real hide or a real unload. That untrusted event gives no LCP (`onLCP.ts` line 213
  checks `event.isTrusted`), so a real click is sent first wherever LCP is wanted.
- Plan fact 6 differs from the run: with `experimental.webVitalsAttribution` the metric
  has no `attribution` key at all (the plan said `null`: the reporter used `?? null`);
  the section prints `"no field"` and reports both the doc and the run. Playwright's
  `addInitScript({ path })` did not expose the `var webVitals` of the IIFE build, so
  `attr.mjs` injects `content` plus `window.webVitals = webVitals`.
- CLS: all 10 saved loads of `probe-attribution` gave 0.0021 (3.10.2's 0.0251 did not
  recur in the saved runs; earlier unsaved scratch runs had 0.0251 in a first load).
  Still unexplained; 3.10.7 must keep measuring with many runs and not claim a cause.
- Not run, stated in the text: duplicate reports from an inline callback, the `fetch`
  `keepalive` fallback, a beacon on a real unload, a real page hide,
  `instrumentation-client`, a vendor.
- Build error for a hook in a Server Component is `TypeError: (0 , d.useEffect) is not a
  function` while prerendering `/_not-found`, not a "Client Component" message; the book
  prints the build output through `tail -n 15 | fold -s -w 88 | sed 's/ *$//'`.
- Glossary rows added: `useReportWebVitals`, `Web Vitals attribution` (with `onLCP`,
  `onINP`, `onCLS`).


## 2026-12-12 — Section 3.10.4 (Lab data: Lighthouse, throttling, noise and budgets)

- Lighthouse 13.8.0 is installed inside each probe into a `mktemp -d` and removed on exit;
  it is never a dependency of `acme-orders`, of the fixture or of the repository root.
  `probe-lighthouse.sh` (port 3483) and `probe-preload.sh` (port 3484) copy
  `examples/3.10/lh-summary.mjs` into that folder; the fixture changes (`zod-split`,
  `no-preload`) live in `examples/3.10/variants/` and are copied in and restored on exit.
- Every Lighthouse figure is a set of 5 runs with median and range in both modes. The plan's
  fact 16 numbers did not all hold: simulate LCP spreads over about 0.9 to
  1.9 s in every saved set (cause not investigated), and devtools scores were 0.93 to 0.96.
  The section prints what the saved runs printed.
- The preload what-if was run in both modes with the shipped page and a `no-preload`
  variant in the same probe: simulate did not separate them (ranges overlap), devtools did
  (1,351 against 2,666 ms). No mode is picked. The "both levers off" state stays not run.
- The budget limit (650,000 bytes for `/catalog`) is the author's choice between the
  measured 583,662 (`zod-split`) and 695,619 (shipped); the cause of the difference is
  left to 3.10.5 (plan fact 4). The budget script sums raw script bytes (not gzip).
- `bf-cache` is reported with its two protocol reasons as Lighthouse printed them; the
  section says the `no-store` header is shown in 3.10.5 (forward reference).
- Not fetched: web.dev scoring and the TBT definition (TBT wording is the author's, flagged
  in the version box). Glossary rows: Lighthouse, simulated throttling, applied
  throttling, performance score, performance budget.

## 2026-12-13: Section 3.10.5 (What the first load ships)

- Answers the two forward references of 3.10.4: the `Cache-Control: private, no-cache,
  no-store, max-age=0, must-revalidate` header is printed (curl, product page) next to
  `x-nextjs-prerender: 1`; the shipped `self-hosting.md` says dynamic pages get that
  header, so the doc and the run are both reported and no side is picked. The bf-cache
  link is only the header name Lighthouse printed (`MainResourceHasCacheControlNoStore`);
  its second reason (`JsNetworkRequestReceivedCacheControlNoStoreResource`) is not
  explained. The 650,000 limit of 3.10.4 sits between 583,662 and 695,619; the 111,957
  difference is the 112,083-byte Zod chunk (value import in `AddToCartForm.tsx`).
- Probes `probe-html.sh` (port 3485) and `probe-chunks.sh` (port 3486), drivers
  `html-stream.mjs`, `reqs.mjs`, `analyze-zod.mjs`; `reqs.mjs` prints the `_rsc`
  requests as sorted counts because their order varied between runs; `next analyze` is
  shown with its output discarded and `export` filtered by `analyze-zod.mjs`.
- Not claimed: why a route is prefetched twice; that header `Link` prefetching is the
  cause of the Zod chunk on other pages (the run shows request yes before and no after
  the split, consistent with it).


## 2026-12-16: Section 3.10.6 (LCP: the hero request)

- New probe `probe-lcp.sh` (port 3487), driver `lcp-parts.mjs`, variants `fetch-priority`
  and `dynamic`; both probe runs saved. No throttling mode is called the truth: applied
  throttling and the CDP throttle separated the preload states, simulated throttling did not.
- The `fetchPriority` variant still produced one `<link rel="preload" as="image">`; the
  shipped `image.md` says not to combine the props. Both are printed, no side picked.
- The plan's dynamic figure (760 to 772 ms) was not reproduced: the variant removes
  `<Suspense>` as well, giving about 980 ms, so the section does not claim the static
  shell's effect. "Both levers off" stays not run. The "LCP 2.8 s to 1.2 s" target is not
  promised.
- Glossary rows: LCP element, LCP breakdown.


## 2026-12-16: Section 3.10.7 (CLS: reserve the space)

- New probes `probe-cls.sh` (port 3488; driver `perf-app/cls-runs.mjs`, 20 fresh loads per
  state, unthrottled and throttled, printing how many loads had each CLS value and the
  shift's `sources` rectangles) and `probe-cls-lh.sh` (port 3490; Lighthouse 13.8.0 in a
  `mktemp -d`, 5 runs per mode); both run twice and saved (`-run1` and final). Variants
  `cls-fix`, `cls-tall`, `cls-img`, `cls-font`, `cls-font-noadjust` in `examples/3.10/variants/`.
  The first two `probe-cls.sh` runs (before the driver output was reflowed to 90 columns)
  are not saved; their counts of the 0.0251 load are quoted in the text as "earlier,
  unsaved runs" (shipped 5 and 3 of 20; same values otherwise).
- The 0.0251 loads (open since 3.10.2 and 3.10.4) are explained as observed: the footer's
  previous rectangle is y 85.0, the footer precedes `<main>` in the HTML (bytes 1,557 and
  5,421) and the shell holds `loading.tsx`'s one-line skeleton. That a frame painted
  before `<main>` arrived is the cause is the fit, not a captured frame. They also remain
  with the reserved-space fallback (the route skeleton is a separate box, not resized).
- The run did not reproduce the plan's "v-cls 0 twice and 0.0251 once" exactly: 0 in 19 and
  18 of 20 loads, 0.0251 in 1 and 2. CLS values differ run to run in every unthrottled
  state; the section reports distributions and never "always".
- The `next/font` `adjustFontFallback` benefit was not shown: the shipped body font-family
  (`system-ui`) overrides Inter, so a variant removes it; with and without the option, 20
  of 20 throttled loads gave 0.0175 (header links 2 px, `main` 4 px). The shipped font doc
  says the option reduces CLS; the run shows no difference; no side is picked. The
  container's installed fonts were not inspected.
- An `<Image>` with no `width`, `height` or `fill` builds without an error on 16.4.6 and
  reserves nothing (0.0290 in 8 of 20 unthrottled loads); throttled it shifted in 0 and 1
  of 20 loads (cause not found).
- Lighthouse CLS for the shipped page: simulate 0.0021 or 0.0251 (3 and 2 of 5, both
  probe runs), devtools 0 in 10 of 10; with the fix simulate gave 0.0251 in 3 of 5 (first
  run) and 0 in 5 of 5 (second), devtools 0 in 10 of 10. The section says "different loads with different paint
  timing" is an untested guess. No hand computation of the shift value is taught.
- 2026-12-16, Section 3.10.10: the ledger lives at `acme-orders/web-next/scripts/perf-notes.md`
  (plan path) and uses the state labels `a0` (after Chapter 3.9, no reporter) and `a` (with
  the reporter); Section 3.10.11 adds rows `b`, `c` and so on. `formatMetric.ts` computes the
  rating itself from the thresholds of Section 3.10.2 instead of echoing the library's
  `rating` field, so the rule is unit-tested; the two were not compared in a run. The probe
  `probe-lab-a.sh` uses the `examples/3.10/perf-app` drivers by path against the real
  project and restores the layout on exit.
- 2026-12-16, Section 3.10.11: file named `3.10.11-lab-reductions-lcp.md` as in the plan
  table. Ledger states: `b` = Lab A plus the three changes, `c` = `b` without `preload`,
  `d` = `b` without Cache Components, `e` = `b` again (noise control); rows `, 1` are the
  first probe run. State `d` follows plan fact 8's recipe and so also removes the
  `"use cache"` of `getCatalog` and the `<Suspense>` of the product details: it changes three
  things and the run does not separate them; "Cache Components off, `<Suspense>` kept"
  was not run. Run versus plan fact 8: here `d` doubled the throttled Playwright LCP (972
  against 492 ms) and the simulated Lighthouse LCP (1,853 against 912 ms) but not the
  applied one (1,360 against 1,389 ms), where the plan expected a small effect everywhere.
  Plan fact 7 held: without `preload` 976 against 492 ms (Playwright), 2,656 against 1,389
  (applied), 1,710 against 912 (simulated); no row reaches the Part plan's 1.2 s.
- 2026-12-16, Section 3.10.11 (same): plan fact 14 re-run with `perf-app/clicks.mjs`:
  requests 1, 3, 5 for 1, 2, 3 clicks before (types `fetch` and `other`, the `other` not
  identified; the plan counted `fetch` only) and 1, 1, 1 after; renders 3 after one click
  in all runs, 3, 3, 3 and 3, 4, 4 before. The CLS change removed the 0.0021 shift in 48 of 48
  loads but the early 0.0251 shift remained (1 of 48 `cls-runs` loads, 4 of 40 `vitals`
  loads of states `b` and `e`); not explained, no fix claimed for it. Plan fact 4 re-run:
  `/catalog` 706,033 to 594,152 raw (the plan's 111,957 was before the reporter), Lighthouse
  byte weight 248,689 to 216,311, score 0.93 to 0.94 with overlapping ranges. Tests 296 to
  299. `examples/3.10/variants/lab-b-before/` holds the four files the probe swaps back;
  `lh-summary.mjs` gained `--weight`. Glossary: `single-flight`.

- 2026-12-16, Section 3.10.13: the LCP exercise measures with `lcp-parts.mjs --slow` (3.10.6)
  instead of `attr.mjs`: unthrottled `attr.mjs` gave load delays of 34 to 63 ms with and
  without `preload` (within noise), the throttled run gives about 40 versus 630 ms. The CLS
  exercise asks for the values of 10 loads, not a guaranteed 0, because the early 0.0251
  shift remained in 2 of 10 unthrottled loads of the solution. No new terms.

## 2026-12-16 3.10.14 intended answers (for the 3.10.15 writer)

Questions only in 3.10.14 (480 prose words). Each answer was checked against the cited
section and the saved output under `examples/3.10/` (second run unless noted). Copy them
after re-checking; keep the hedges the sections use.

Interview questions

1. LCP 2,500 / INP 200 / CLS 0.1 ms-or-score bounds for "good" (poor above 4,000 / 500 /
   0.25). Read from the `web-vitals` 6.2.3 source (`npm pack`); a value equal to a bound
   gets the better rating. TTFB (800) and FCP (1,800) support them. 3.10.2,
   `thresholds-output.txt`, `rate-output.txt`.
2. Field = real users' browsers (RUM): truth, late, noisy. Lab = your controlled setup:
   repeatable, wrong in nameable ways. The book has lab data only (loopback, headless
   Chrome 158). One page gave unthrottled median 68 ms and throttled 476 ms, both true
   and "good". 3.10.2, `probe-vitals-output.txt`. Caution: the 3.10.2 prose says 96 for
   the unthrottled median while the saved output shows 68 (the 3.10.15 writer: say
   "unthrottled and throttled medians" and quote the output, not the prose).
3. The score is a weighted summary (TBT 30, LCP 25, CLS 25, FCP 10, speed index 10), not a
   metric the browser reports; TBT weighs most. 3.10.4, `probe-lighthouse-output.txt`.
4. Simulated = full-speed load then an estimate; applied = the browser really slowed.
   With versus without preload: simulated ranges overlapped (912 to 1,867 vs 1,719 to
   1,871 ms); applied separated 1,351 from 2,666 ms. A 0.02 score change hides in noise
   (0.94 to 0.99 across five runs). 3.10.4, `probe-preload-output.txt`.
5. LCP waits for the largest element: the hero `IMG` on the product page, the `H1` on `/`
   and `/catalog`. Parts: TTFB, resource load delay, resource load time, element render
   delay. Without preload the load delay went 41 to 644 ms (run 1), the others barely
   moved. 3.10.6, `probe-lcp-output.txt`.
6. Run: `fetchPriority="high"` with `loading="eager"` gave 504 ms (Playwright) and 1,386
   (applied), near preload, but Next.js still emitted one preload link, so it is not
   `fetchPriority` alone. The shipped `image.md` says not to combine them; the run shows
   the link; the book sides with neither. 3.10.6, `probe-lcp-output.txt`.
7. A shift is an element moving between frames without a user action. Rule: give late
   content a box of its final size. Shipped footer moved y 474.4 to 510.4 (0.0021);
   the same-size fallback gave 0 in 18 of 20 loads; a fallback twice as tall shifted the
   other way, 582.4 to 510.4 (0.0043); `<Image>` with no size reserved nothing (footer
   266.9 to 508.4, 0.0290). The early 0.0251 shift is unexplained. 3.10.7,
   `probe-cls-output.txt`.
8. INP = slowest interaction: input delay + processing + presentation delay. The 300 ms
   loop gave 304 to 312 ms; after a yield the click took 16 ms or less, but the 300 ms
   long task still ran and a second click 20 ms later waited 279 to 291 ms. Lower it by
   splitting work into yielding pieces or removing it. 3.10.8, `probe-inp-output.txt`.
9. Hedge: the run shows `/` at 580,634 raw bytes (9 scripts) and `/catalog` 695,619;
   the reason for the base is not isolated in the text. The root layout's reporter added
   10,232 raw bytes (10,414 in the lab). 3.10.5, `probe-html-output.txt`;
   3.10.3, `probe-reporter-output.txt`.
10. A bundler follows imports, so a Client Component pays for everything it imports.
    `AddToCartForm.tsx` imported a value from `schema.ts`, which imports Zod: one
    112,083-byte chunk. Moving the constant to `state.ts` cut `/catalog` from 695,619 to
    583,662 bytes (111,957 fewer). 3.10.5, `probe-chunks-output.txt`; 3.10.9.
11. Worth it for code a click or scroll may never reach (modal, chart, editor): the
    panel chunk was requested only after the click, 756,511 to 588,233 bytes. Not when
    open on load. In a Server Component `dynamic` split nothing (759,839 bytes, chunk at
    once) and `ssr: false` failed the build. 3.10.9, `probe-less-js-output.txt`.
12. A budget is a stated limit checked on every change: `budget.mjs` sums the script
    bytes of a route's HTML and exits 1 over the limit; 650,000 is the author's choice
    between 583,662 and 695,619. Gzip is nearer the wire (212,813 for `/catalog`).
    3.10.4, `probe-lighthouse-output.txt`; 3.10.5.

Quiz

1. Resource load delay, 41 to 644 ms (3.10.6, `probe-lcp-output.txt`).
2. 1, 1 and 1 request (before: 1, 3 and 5) (3.10.11, `probe-lab-b-output.txt`).
3. Nothing split: 759,839 bytes against 756,511 static, chunk requested before the
   click (3.10.9, `probe-less-js-output.txt`).
4. `0hnoxtdczagsk.js`, 112,083 bytes; `/catalog` lost 111,957 bytes (3.10.5,
   `probe-chunks-output.txt`).
5. good, needs-improvement, poor; INP 312 is needs-improvement (3.10.2,
   `rate-output.txt`).
6. "`ssr: false` is not allowed with `next/dynamic` in Server Components. Please move it
   into a Client Component." (3.10.9, `probe-less-js-output.txt`).
7. 0 of 10: `onLCP` ignores untrusted events (`isTrusted`, line 213); a click is trusted
   (3.10.3, `probe-reporter-output.txt`, `probe-attribution-output.txt`).
8. Scripts 12 to 10; `_rsc` requests 6 to 4 (the two `/catalog` ones gone); the Zod
   chunk no longer requested (3.10.9, `probe-less-js-output.txt`).
9. before, after, lazy (readyState interactive, then complete, complete); `before` and
   `after` had preload links; no `<script src>` for `before.js` in the HTML, a
   `self.__next_s` queue entry instead (3.10.8, `probe-inp-output.txt`).

## 2026-12-16 3.10.15 answer key

Answers re-checked against the saved outputs; all matched the 3.10.14 entry. The section
quotes `probe-vitals-output.txt` (unthrottled median 68 ms) and lists the 3.10.2 and
3.10.6 prose "96 ms" as a conflict for the review pass. Further-reading paths are under
`acme-orders/web-next/node_modules/next/dist/docs/01-app/` (checked to exist). Section
is 956 prose words, over the 700 target, within the 1,000 cap; chapter 6,923.

## 2026-12-16 Chapter 3.10 review fixes

The author delegated every decision to the fix agent. Rules applied: teach only what a
run shows; report both sides where run and docs disagree; no overstatement; word caps.

1. Target (review item 1, M-5): the book states no LCP target (the Part plan's 2.8 s to
   1.2 s). It was never reached and appears nowhere else; the lab ends with its measured
   rows. The three "the plan's earlier figure" sentences were deleted from the book.
2. One-sentence "Mistakes" and "Trade-off" lines in 3.10.4 to 3.10.9 (review item 2,
   L-14): accepted as in 3.9 L-6. The 7,000-word cap leaves no room for a full
   broken-code walkthrough per section; 3.10.3 and the clinic carry the full form.
3. The 0.0251 shift (review item 3, M-2): print the saved evidence, hedged, claim no
   cause. 3.10.11 now says state d gave 0.0251 in all 20 loads (10 per probe run,
   `probe-lab-b-output*.txt`); 3.10.7 marks "the footer precedes `<main>`" as a guess,
   untested, and the same-size fallback as the fix for the 0.0021 shift only. The
   unsaved "5 and 3" counts were deleted.
4. ex-prefetch and ex-cls (review item 4): accepted as verified by run output and diff,
   as 3.10.15 states; no new test (a `node:test` over a browser run would be as flaky
   as the 0.0251 count it would assert).
5. M-1 resolved by a real run: `probe-hide.sh` (beacon variant, server log; the console
   of a leaving page never reaches Playwright). With no click, a scripted hide gave LCP
   in 0 of 10 loads while the pages were open; navigating away (real, trusted hide) gave
   10 of 10; closing a page also finalizes LCP. A second tab and focus-emulation changes
   did not hide a Playwright-driven tab (not in the book). The clinic and quiz 7 now
   teach "the test reporter's faked hide is ignored", not a symptom a user meets.
6. 296 tests (M-8): reproduced by putting the committed Lab A `perf.test.mts` (commit
   8484143) back for one run (`examples/3.10/lab-gates.sh a`); outputs saved as
   `lab-a-gates-output.txt` and `lab-b-gates-output.txt`.

3.10.14 intended answers, changed by the fixes (the rest are unchanged):

- Interview 8: "Roughly the slowest interaction"; the rest as before.
- Interview 9: `/` 580,634 raw bytes in 9 scripts, cause not isolated; the lab reporter
  added 10,414 bytes (10,232 in the fixture of 3.10.3).
- Quiz 7 (question now says "with a scripted page hide ... what did a real hide do?"):
  0 of 10 at a scripted hide, `onLCP` ignores untrusted events, a click is trusted, a
  real hide gave 10 of 10 (3.10.3, 3.10.12, `probe-hide-output.txt`).
- 3.10.2 unthrottled LCP median is 68 ms in the printed run (96 ms in the first run);
  the 3.10.15 caveat about it was removed.
- Hover with `prefetch={false}`: the shipped `link.md` (App Router) says never, on
  entering the viewport or on hover; not run.

## 2026-12-16 — Chapter 3.11 plan (course/plans/chapter-3.11.md, approved automatically)

Section list (15, budget 6,510 prose words, Part plan 6,400, +1.7%, inside the 10% rule;
hard cap 7,000): 3.11.1 why this matters (260); 3.11.2 self-hosting, `next start`,
output tracing, `standalone` (500); 3.11.3 a container for it, the multi-stage Dockerfile
(480); 3.11.4 configuration at build time and at run time (440); 3.11.5 secrets,
`server-only`, taint, failing early (470); 3.11.6 security headers, `headers()` and
Proxy (430); 3.11.7 Content Security Policy under Cache Components (510); 3.11.8 where
the cache lives, `cacheMaxMemorySize` and `cacheHandlers` (450); 3.11.9 more than one
instance, build ID, deployment ID, a reverse proxy (450); 3.11.10 guided lab A, build,
standalone and the image (450); 3.11.11 guided lab B, headers, validated environment,
`server-only` (460); 3.11.12 clinic (300); 3.11.13 exercises (190); 3.11.14 interview (12)
and quiz (9), questions only (440); 3.11.15 summary, cheat sheet, answer key (680). Same
shape as 3.9 and 3.10: eight core sections, two labs ("build and ship", then "secure and
validate").

1. Docker: `docker --version` is 29.9.3 and the client exists, but no daemon runs
   (`failed to connect to the docker API at unix:///var/run/docker.sock`). A rootful
   `dockerd --data-root ... --exec-root ... -H unix://<dir>/d.sock` started by hand in 3 s,
   pulled `node:26.14.0-bookworm-slim` and `nginx:stable-alpine`, built the three-stage
   image and ran it. Decision: the chapter uses real Docker builds and runs (not a
   "linted and read" Dockerfile); the book says the daemon was started by hand, the probes
   stop with one line and the `dockerd` command when `docker info` fails, and a reader
   without Docker can follow the by-hand steps of 3.11.2 (same folder as the `runner`
   stage). The sandbox's TLS interception makes `npm ci` fail inside a build
   (`SELF_SIGNED_CERT_IN_CHAIN`); the Dockerfile has `ARG BASE_IMAGE` and the probe builds a
   base image that trusts the egress CA only when `NODE_EXTRA_CA_CERTS` names a file
   (GUIDE.md, not the book's main flow).
2. Security headers go in `next.config.ts` through `headers()`, not in `proxy.ts` (the Part
   plan row said Proxy). Runs: `headers()` reached a page, an API route, a `public` file,
   a static chunk, the image URL, a 404 and the proxy's own `400` and `302`; a header set
   in Proxy missed the chunk, the image URL (matcher, 3.8.3) and both early returns.
   `proxy.ts` is unchanged by the chapter; Proxy is run in 3.11.6 as the alternative.
3. CSP has no per-request nonce. The shipped Proxy recipe on this app (Cache Components,
   `◐` routes) gave 26 scripts on `/catalog`, 14 with a nonce, 12 console violations and a
   page that never became interactive; the shipped doc says PPR is incompatible with
   nonce CSP. The lab policy is `script-src 'self' 'unsafe-inline'` through `headers()`
   (0 violations on four pages), with its limits stated; `'self'` alone gives 14
   inline-script violations; report-only shows them without blocking; `experimental.sri`
   adds `integrity` attributes and leaves the inline violations (interactivity of that run
   to be printed by the 3.11.7 writer). No number is claimed for the cost of dynamic
   rendering.
4. Base image pinned `node:26.14.0-bookworm-slim` through `ARG NODE_VERSION`: the floating
   `node:26-bookworm-slim` is v26.15.0 on 2026-12-16, versions.md pins 26.14.0. Image 415 MB
   against 1.22 GB for a single stage; `docker stop` 0.22 s exit 143 against 0.72 s exit 1
   for `npm start`.
5. `output: "standalone"` is 46 MB and 1,476 files with eleven packages against 378 MB of
   `node_modules`. `next build --debug` prints no trace (7 extra lines: a redirect block):
   the book reads `.next/*.nft.json`. A computed `readFile` path gives the Turbopack
   warning "Dynamic filesystem access causes tracing of the whole project" and a standalone
   folder that contains `app/`, `src/`, `test/`, `scripts/` and the lock file;
   `outputFileTracingExcludes` removes three of them. No attempt produced an untraced
   file, so the book does not claim one.
6. `server-only` makes the build fail (two errors, import traces, "Pages Router" wording
   quoted as misleading, no package installed); a plain `process.env.X` in a Client
   Component builds and reads empty; `NEXT_PUBLIC_X` is inlined. The Part plan's "probed
   `next build` failure when the secret leaks" is true only with `server-only`.
7. `register` in `instrumentation.ts` that throws leaves the process running and every
   request `500` (it does not exit): "fail fast" needs the health check. The lab's
   `readEnv` is strict only when `APP_ENV=production`, so earlier probes and builds with no
   variables keep working.
8. `allowImportingTsExtensions` must be added to `web-next/tsconfig.json` when
   `next.config.ts` imports a `.ts` file (TS5097 and a failed `next build` otherwise).
9. Cache storage: `cacheMaxMemorySize: 0` stops `"use cache"` results being kept; a file
   handler shared by two instances gives one value and a shared invalidation; the default
   handler gives two values and a stale second instance; with only a `remote` handler the
   `"use cache"` value differs per instance and the `"use cache: remote"` value is shared.
   Redis and `refreshTags` against a real shared store are not run.
10. nginx 1.30.9 did not delay a five-tick stream with default settings or with
    `proxy_buffering off`; with `gzip on` the first byte took 1.507 s (direct 0.003 s) and
    `X-Accel-Buffering: no` sent by Next.js through `headers()` brought it back to 0.007 s.
    The 24 KB product page showed no difference. Next.js sends no such header itself.
11. Terms added to the Part plan table (taught only in 3.11): image, container, layer,
    multi-stage build, `.dockerignore`, `NEXT_PUBLIC_` variable, build-time vs run-time
    configuration, Data Access Layer, taint, `register` (instrumentation), fail fast, HSTS,
    `poweredByHeader`, Content Security Policy, nonce, `'unsafe-inline'`, report-only mode,
    cache handler, soft tag, build ID, `deploymentId`, version skew, reverse proxy. The Part
    plan's "1.10 env vars" prerequisite does not exist (1.10 is TypeScript foundations); 3.11.4
    defines environment variables in one sentence and cross-references 1.12.7 and Chapter 4.8.
12. Budget 6,510 against 6,400 (+1.7%); added files beyond the Part plan creates column:
    `src/security/headers.ts`, `src/config/env.ts`, `src/config/serverEnv.ts`,
    `instrumentation.ts`, `test/security.test.mts`, and the `tsconfig.json` option.
13. Not verified and not to be taught as fact: HSTS handling in browsers (specification),
    a Kubernetes rollout, the Server Actions decrypt failure between builds, `after()` draining,
    `sharp` memory, Redis handlers, rootless or ARM Docker, taint beyond one string, SRI
    interactivity (rerun), Windows. Lesson from the plan's own scratch: a doubled
    `node_modules` (a `tar` exclude that did not match, then `cp -al` into an existing
    folder) produced a broken `standalone` output; fixtures check `ls node_modules | wc -l`
    (24) and that `node_modules/node_modules` does not exist.
14. Ports for 3.11 probes start at 3501 (scratch used 3501 to 3524). Scratch runs left no
    server, container or nginx running; the hand-started `dockerd` is stopped by pid.

## 2026-12-16: Section 3.11.2 (Self-hosting: `next start`, output tracing and `standalone`)

1. Fixture `examples/3.11/deploy-app/` (copy of `web-next` sources at the 3.10 state,
   `node_modules` hard-linked with `cp -al`, 24 entries, no doubled `node_modules`). The
   copied `test/` folder was replaced by one `test/smoke.test.mts` stand-in so
   `npm run typecheck:examples` passes and a whole-project trace still has a `test/`
   folder to sweep in. `variants/` and `trace-reader.mjs` belong to the fixture and are
   hidden by the reader from the file lists.
2. Where the run differed from the plan: `next-server.js.nft.json` lists 1,121 files
   (plan 1,205); the computed-path route trace is 198 files and the standalone folder
   1,566 files (plan 195 and 1,569); `outputFileTracingExcludes` removes three files
   (the plan's count of ten came from the copied tests). The book prints the runs.
3. `next build --debug` was not re-run, so the section makes no claim about it
   (plan fact 4 stays a plan note). The effect of a missed file at run time and
   `outputFileTracingIncludes` were not run.
4. Probe commands print `$CHUNK` as a variable (chunk file names change between
   builds); `.next` size is not printed (63 or 64 MB between runs).

## 2026-12-16: Section 3.11.3 (A container for it: the multi-stage Dockerfile)

1. The plan's "28 lines" Dockerfile is 27 lines (no `HEALTHCHECK`; the health check is
   shown with `--health-cmd` only, so the Dockerfile instruction is marked not run).
2. The one-stage image is 1,158 MB in this run against the plan's 1.22 GB. The shipped
   probe keeps a `.dockerignore`, which the scratch may not have had; the difference was
   not investigated, so the book prints this run's number.
3. Memory figures from `docker stats` (77 to 87 MiB for both images) differ from the
   plan (63 and 90 MiB); the book makes no memory claim. The `--read-only` run did not
   print the plan's `Failed to update prerender cache` line; the book says "four error
   lines" and prints what the run printed.
4. The probe prints the Node.js version of the image (the host shell has Node 22.23.5,
   not 26; the docker probes do not use the host Node).
5. Docker runs need the daemon; `need_docker` stops with one line when it is missing.
   The sandbox's TLS-intercepting proxy needs `acme-node-ca` through `ARG BASE_IMAGE`;
   the failure without it is saved in the probe output.

## 2026-12-16: Section 3.11.5 (Secrets: `server-only`, taint and failing early)

1. The plan's "Data Access Layer" glossary row is not added: the row `data access layer`
   exists (3.6.7, run in 3.8.9); 3.11.5 cross-references it and the DTO row (3.7.10).
2. Plan fact 8 is corrected: with the variable set at build, a plain `process.env.X` in a
   Client Component builds, and the server render writes the value into the prerendered
   HTML; only the browser chunk is free of it. The book states the observed run and says
   no browser was run.
3. The shipped `instrumentation.md` ("must complete before the server is ready") and the
   run (process alive, health 500) disagree; the book reports both and picks no side.

## 2026-12-16: Section 3.11.7 (Content Security Policy under Cache Components)

1. The CSP runs use five fixture variants under `examples/3.11/deploy-app/variants/csp/`
   (`ns` Proxy nonce, `in`, `self`, `ro`, `sri`); the Proxy variant imports the rules
   through the `@/src/auth/rules` alias because `next build` type-checks `variants/`.
2. Nonces are counted in the served HTML, not the DOM (Chrome hides the attribute).
3. The shipped guide ("PPR is incompatible with nonce-based CSP") and the run agree; the
   book names no cost for giving up the static shell because none was measured.

## 2026-12-16: Section 3.11.8 (Where the cache lives)

1. The file-based cache handler is a fixture in `.cjs` (Next.js loads it by path) and is
   labelled not production-grade; ports 3510 to 3512 are used (plan: 3511, 3512).
2. Redis, `refreshTags` and `getExpiration` against a real shared store stay unverified and
   are flagged in the section's version box.

## 2026-12-16: Section 3.11.9 (More than one instance)

1. Streaming through nginx is taught with a `compress: false` build as well as the
   default build, because the default build showed no buffering with `gzip on`
   (Next.js already compresses); the plan's single-case claim is replaced by the two
   observed cases.
2. The `x-deployment-id` mismatch is not taught as a server `307`: the `307` is the
   `_rsc` redirect. The section says the server answers `200` and the browser decides.

## 2026-12-16: Section 3.11.10 (Guided lab A)

1. `scripts/probe.sh` against the lab build gives seven `ok` and three `FAIL`, not the
   plan's six and four: the lab sets `poweredByHeader: false`, so `no X-Powered-By`
   already passes. The section says so; Lab B turns the other three `ok`.
2. The lab's probe lives at `examples/3.11/probe-lab-a.sh` (beside the other 3.11
   probes and `probe-lib.sh`); `examples/3.11/lab/` holds the gate script and output.
3. GUIDE.md gets the sandbox CA base image paragraph (`ARG BASE_IMAGE`, `acme-node-ca`)
   flagged by the 3.11.3 writer.

## 2026-12-16: Section 3.11.11 (Guided lab B)

1. `readEnv` makes the two secrets optional unless `APP_ENV` is `production` (plan fact 10
   had them always required): with no variable the lab still builds and starts, and the
   failure run sets `APP_ENV=production`. A present but invalid value fails everywhere.
2. The container step with `docker run -e ...` is not run in this section (Lab A already
   ran the image; Lab B's probe uses `next start`, no Docker). The section says so.
3. `test/security.test.mts` imports without the `.ts` extension, like the other tests, so
   only `next.config.ts` needs `allowImportingTsExtensions`.
4. Probe output is wrapped for display (`fold`, one `sed`) so code lines stay at 90
   characters; the section says so.

## 2026-12-16: Section 3.11.12 (Clinic)

1. The clinic reuses the `deploy-app` fixture and its variants (`variants/csp/*`,
   `variants/data`, `variants/standalone`) instead of copying them; `examples/3.11/clinic/`
   holds only the new files (two route files and `debug.sh`).
2. The four debugging commands are run against the `HOSTNAME=localhost` container with a
   `--health-cmd`, because that container shows the point: health `healthy`, host `000`.
3. Fix diffs are real `diff -u` output where files exist (cases 3 and 4) and hand-written
   `docker run` diffs where the fix is a flag (cases 1 and 2).

## 2026-12-16: Section 3.11.13 (Exercises)

1. `ex-headers` is checked by a unit test on `headers()` of the exercise's own
   `next.config.ts` (typed locally, since `next` is not installed beside `examples/`),
   not on `acme-orders/web-next`; `run-all.sh` also builds the solution and prints the
   real response header. `acme-orders` is never touched.
2. `ex-env` checks the `<p>` of the HTML body. On the starter, the route is `◐` and the
   same response's RSC payload held the run-time value; a headless Chrome page showed
   the run-time value (one run, not saved). Reported in the progress log, no side taken.
3. `ex-ignore`'s solution is the fixture's own `.dockerignore`; its starter keeps only
   `*.log`.

## 2026-12-16: 3.11.14 intended answers (for the 3.11.15 writer)

Files are under `examples/3.11/`. All 21 were checked against the section text and the
saved output. Hedges from the writers (3.11.4, 3.11.5, 3.11.9, 3.11.12, 3.11.13) must
carry into the answers: no browser was run; the `<p>` of the HTML is the thing measured.

Interview (3.11.14 numbering):

1. Standalone (3.11.2, `probe-standalone-output.txt`): `public` and `.next/static` are not
   in the folder (the shipped docs: a CDN should serve them); copy them in. Without the
   copies, `/products/tea-01.jpg`, the chunk and `/_next/image` answered 404; pages and
   `/api/health` 200 (the HTML only: no browser opened).
2. Tracing (3.11.2, `probe-trace-output.txt`): literal 112 files, one data file; templated
   114, three; computed 198 with "Dynamic filesystem access causes tracing of the whole
   project" and `src`, `test`, `scripts` in the standalone folder. Fix: a literal path.
3. Multi-stage (3.11.3, `probe-container-output.txt`): 1,158 MB against 415 MB; `runner`
   copies only standalone, static, public. After one edit `npm ci` was `CACHED`
   (package files copied before `COPY . .`). One stage keeps npm, sources, dev deps.
4. Variables (3.11.4, `probe-env-output.txt`): a read in a prerendered render is the
   build's (`build: build-a` twice; `env-probe.html` holds it); after `connection()` it
   follows the process (`run-b`, `run-c`); `NEXT_PUBLIC_` is replaced at build (`label-a`
   in 1 chunk) and public. Say HTML body only; the RSC payload was not measured here.
5. `ARG` vs secret (3.11.4, same file): `ARG` value in 2 `docker history` lines, secret
   mount 0, `/run/secrets` absent. The `ARG` stays in the image for anyone who can pull it.
6. `server-only` vs taint (3.11.5, `probe-secrets-output.txt`): `server-only` fails the
   build (2 errors, import trace); `tsc` exit 0, so only the build catches it (its message
   says "Pages Router": misleading). Taint: build passed, 200, 0 occurrences in the HTML,
   log `Error: Do not pass the payment key to the client.`; guards one original value.
7. `register` (3.11.5 and 3.11.11, `probe-secrets-output.txt`, `probe-lab-b-output.txt`):
   the error is logged, yet `process: alive` and `/api/health` 500 (the docs say `register`
   completes before requests; the run differs, reported not explained). A health check
   must restart it (Chapter 4.11). Valid values: `register: environment ok`, 200.
8. `headers()` vs Proxy (3.11.6, `probe-headers-output.txt`): Proxy 4/4 on page, API,
   `public`, `robots.txt`, 404; 0/4 on static chunk and image (matcher excludes them) and
   the proxy's own `400` and `302` (return before the `set` line). `headers()` 4/4 on
   all nine; `poweredByHeader: false` removes `X-Powered-By`.
9. No nonce CSP (3.11.7, `probe-csp-output.txt`): the shell is prerendered before a
   request, so it has no per-request nonce; 12 of 26 tags lacked one, 12 violations,
   refresh dead, routes still `◐`. Cost of per-request rendering not measured. Report-only
   logged 14 as `info`, blocked nothing, refresh worked. `'unsafe-inline'`: 0 violations
   but an injected inline script is not stopped (no attack run).
10. Cache (3.11.8, `probe-cache-output.txt`): in each process's memory; two instances give
    two pids; after `revalidateTag` on A, B stayed stale (`22230@21:35:15.155`). File
    handler: same stamp on both, both new after revalidate. `cacheMaxMemorySize: 0` turns
    the in-memory cache off (three different times, one pid). Redis not run.
11. IDs (3.11.9, `probe-instances-output.txt`): build ID random per build (21 chars) unless
    `generateBuildId` (`abc1234` twice); `deploymentId` puts `?dpl=` on assets (22 in
    `/catalog` HTML). Server never refused `old-one`: `200` with `?_rsc`. The `307` to
    `?_rsc` is the `_rsc` validation redirect, also for the matching ID; not a skew proof.
    The mismatch comparison is in the browser: not run.
12. Stream (3.11.9, same file): default `compress`: `gzip on` changed nothing (ttfb
    0.011 s). `compress: false` plus `gzip on` and a gzip client: 1.211 s, five ticks
    together; `add_header` did not help (1.213 s); Next.js sending `X-Accel-Buffering: no`
    restored 0.011 s and 0.3 s ticks. A 24 KB page hides it.

Quiz:

1. 1,476 files, eleven packages, 46,608 KB; against 24 entries and 378 MB (3.11.2,
   `probe-standalone-output.txt`).
2. `/products/tea-01.jpg`, `/_next/<chunk>`, `/_next/image?...` (3.11.2, same file).
3. 1,158 MB and 415 MB; exit code 143 (0.2 s) (3.11.3, `probe-container-output.txt`).
4. 360.51 MB without, 4.36 kB with; `.env.local` readable without (3.11.3).
5. `build: build-a`, `public: label-a`, `request: run-b` (3.11.4, `probe-env-output.txt`).
6. 5 of 9 with Proxy (page, API, `public`, `robots.txt`, 404); 9 of 9 with `headers()`
   (3.11.6, `probe-headers-output.txt`).
7. 12 with the nonce policy; 0 with `script-src 'self' 'unsafe-inline'` (3.11.7,
   `probe-csp-output.txt`; the lab policy 0 on four pages in 3.11.11, `probe-lab-b-output.txt`).
8. Three (three requests, three times; default and 1024 gave one) (3.11.8,
   `probe-cache-output.txt`; the starter of `ex-cache` also gave 3, `exercises-output.txt`).
9. 1.211 s with `gzip on` and `compress: false` and a gzip client; 0.011 s with
   `X-Accel-Buffering: no` (3.11.9, `probe-instances-output.txt`).

Not asked, but available to the answer key: read-only container (3.11.3, 3.11.12) answers
200 with 4 matching log lines until two `tmpfs` mounts.

## 2026-12-16: Chapter 3.11 review fixes

Author delegated all decisions. Review: reviews/chapter-3.11.md; all 28 findings applied.

1. H-1: teach what a browser shows. The HTML markup of a prerendered read keeps the build
   value; the RSC payload of the same response and Chrome 158 (after hydration, React
   error #418) show the run-time value. Saved in `examples/3.11/probe-env-browser-output.txt`
   (two identical runs). The rule "frozen at build" is no longer taught for server reads.
2. H-2: Exercise 1 is reworded to the HTML response (what `curl` gets) and keeps its
   `check-env.mjs`; the version box and 3.11.4 say the starter already shows `run-b` in
   Chrome. No Chrome check was added (it would need `PLAYWRIGHT_DIR` in the exercise).
3. L-9: the list share of the answer key (36%) is accepted, as in 3.9.15 and 3.10.15.
4. The "3.11.14 intended answers" entry above is superseded for answers 1, 3, 4, 5, 7, 9
   and 12 and quiz answer 5: they now carry "HTML only: no browser opened" (1), "no
   sources or dev dependencies" (3), the markup/RSC/Chrome statement (4, quiz 5), every
   route answering 500 (7), "cost of per-request rendering not measured" (9) and the
   shipped-guide disagreement about nginx buffering (12). 3.11.15 equals this list.
5. New saved runs: `probe-env-browser.sh` (+ `browser-lines.mjs`, ports 3550, 3551) and an
   extended `probe-secrets.sh` (routes and log order of a throwing `register`).
6. Site tooling: `site/lib/markdown/highlight.ts` gained the `docker`, `diff` and `nginx`
   grammars (the 3.11 fences failed the site test).
7. Word budget: 6,976 prose words, 24 under the cap; no further additions to 3.11 without
   cuts.


## 2026-12-16 — Part 03 final review: decisions (delegated by the author)

Source: reviews/part-03-final.md (1 High, 8 Medium, 13 Low). The author delegated every
decision; these entries apply them.

1. H-1 (3.6 lab arc): decided to RECORD the deviation, not to write content. Chapter 3.6
   is at 6,998 of 7,000 words. Not delivered: `updateQuantity`, `checkoutOrder` with the
   Part 02 checkout schema, `redirect('/cart/thanks')`, `CheckoutForm.tsx`, the
   `useOptimistic` "Adding..." pill, `web-next/test/forms.test.mjs`, a real `/cart` page,
   and the shared `web/src/domain/` reuse (`web-next` imports nothing from
   `acme-orders/web`). Delivered: `addToCartAction`, `publishProductAction`, Zod used
   directly, `test/cart.test.mts` and `publish.test.mts`. Part plan row 3.6 and the
   section 6 domain sentences are amended (supersedes the 2026-12-10 note that the reuse
   "is decided in the 3.6 lab"). `useOptimistic` in Next.js: no outline chapter fits
   (2.8.5 teaches the hook; Part 09.9 is rendering strategies and budgets), so it is an
   accepted gap (Part plan section 11).
2. M-1: Part plan rows 3.6, 3.8-3.11, the budget table (actual words from
   `node scripts/word-count.mjs`) and the term table (3.9-3.11 terms) amended to the
   chapter plans' deviations. 3.9-3.11 end 9.0-9.2% above their 6,400 Part budget (chapter
   plans 6,660, 6,560, 6,510): accepted deviation (L-10), inside the 10% rule and the
   7,000 cap.
3. M-2: "frozen at build" now carries a pointer to Section 3.11.4 ("HTML markup") in
   3.4.7, 3.4.10, 3.4.15 and 3.7.15. Word counts after: 3.4 5,758; 3.7 6,985 (cap 6,986).
4. M-3: `acme-orders/web-next/app/(backoffice)/page.tsx` is KEPT; no acme-orders code
   changes. It resolves to `/` beside `app/page.tsx`, builds silently and is never
   served (3.3.9 records the observation). 3.1.10 interview answer 6 now says a group
   page for `/` beside `app/page.tsx` did not fail (Section 3.3.9).
5. M-4: sources convention: Part 03 further-reading lists in 3.2.13, 3.3.14, 3.4.14 and
   3.5.14 now say "not fetched" and that the links are those of the installed docs;
   3.1.12 says "fetched on 2026-12-04 and not re-checked since".
6. M-5 (Server Action `Origin` check, CSRF) and M-6 (`useRouter`, `usePathname`,
   `useSearchParams`, `router.refresh()`, client Router Cache): accepted gaps, listed in
   Part plan section 11. M-5 could be taught in Chapter 8.4; no outline chapter owns M-6.
   No prose added.
7. M-7 (Part 02 2.6.8 prints `calls: 2`, a clean run prints `calls: 1`): confirmed by the
   review, NOT changed here; left OPEN for a Part 02 pass (re-paste the real output or
   explain the change).
8. M-8: `/home/user/FullStack-course-by-folder/node_modules/node_modules` (untracked,
   git-ignored, dated 2026-12-12, breaks Part 02 React examples with "Invalid hook call")
   was NOT deleted: not knowingly created in this session. The author can remove it with
   `rm -rf /home/user/FullStack-course-by-folder/node_modules/node_modules`.
9. Low: fixed L-1 (`readEnv` re-pointed to 3.11.5; rows `prerender; build-time render`
   and `session lookup` added; `Permissions-Policy` stays at 3.11.13, the exercise that
   defines it, 3.11.6 only lists it under "not run"), L-3, L-4, L-5, L-8, L-9, L-12.
   Accepted (Part plan amended, no prose): L-2, L-6, L-7 (TanStack comparison, `next
   build --webpack`, `viewport`), L-10, L-11, L-13.
10. Part 03 is marked complete in course/progress.md; Next: Part 04 plan.

## 2026-12-20 — Part 04 plan (course/plans/part-04.md, approved automatically)

Approval was automatic by standing delegation from the author (as for Parts 01 and 03):
the plan carries `Status: approved (automatic, 2026-12-20)`, and chapter plans are
approved automatically too. Written on branch `claude/part-04-nodejs` from `main`
(8dff125).

1. Chapter order is the outline's order (4.1-4.11), unchanged, with a dependency table
   and reasons (3 and 4 before 5 and 7; 6 before 7; 8 after 7; 10 after 9; 11 last).
2. Term ownership: one owner per term. Node-specific senses of general terms get their
   own rows: "backpressure (Node stream sense)" (4.4; 3.7.6 keeps the general term and
   Web Streams), phases/`nextTick`/event loop delay (4.1; 1.6.2 keeps the event loop),
   liveness/readiness (4.11; 3.7.10 keeps "health route"), process-level
   `uncaughtException`/`unhandledRejection` handlers (4.8; 1.6.4 keeps the default mode),
   `--max-old-space-size` (4.11; 1.9.2 forwards there). 13 forward-reference promises
   from Parts 01-03 are listed as binding on the owning chapter (plan 3.3).
3. 4.8 cross-references 3.11.4 and 3.11.5 (environment variables, secrets, fail fast);
   4.11 cross-references 3.11.3 (container), 3.7.10 (health route) and 3.11.9, and does
   not re-teach `next start`, standalone output, the Dockerfile, `instrumentation.ts`,
   `server-only` or security headers.
4. Lab: new `acme-orders/server/` (own `tsconfig.json`, no own `package.json`, Node core
   modules only plus the existing Zod and core package). Chapter 4.1 changes the
   `typecheck` script (`&& tsc -p server`) and the `test` glob (`server`). No change under
   `web/` or `web-next/`. Baseline run 2026-12-20: `npm test` 306 pass / 0 fail;
   `npm run typecheck` passes. The service is built from `node:http` so Part 05 can swap
   in Express and NestJS.
5. Budget: 11 x 6,400 = 70,400 prose words; any chapter may be raised to 7,000 only with a
   reason in its chapter plan; Part total below 77,000.
6. Versions: no pin changes. Node.js 26.14.0 kept although v26.15.1 (2026-12-17) exists
   (installed runtime and the 3.11 image use 26.14.0); @types/node 26.6.6 kept (latest
   26.6.12); both notes written to course/versions.md. New rows to add when used:
   autocannon 9.0.0 (named; only from a temp folder), pino 10.4.0 and undici 8.14.1
   (named only), clinic 13.0.0 and 0x 6.0.0 (considered, not used). No new dependency in
   `acme-orders`.
7. Environment notes recorded in the plan: Node v26.14.0, Docker 29.9.3 (client; no
   daemon by default, private dockerd on /tmp/dk311), 4 CPUs, nodejs.org reachable;
   plan facts must be re-run by each chapter's plan writer.

## 2026-12-20 — Chapter 4.1 plan (course/plans/chapter-4.1.md, approved automatically)

Approval was automatic by standing delegation from the author (`Status: approved
(automatic, 2026-12-20)`). Written on branch `claude/part-04-nodejs`. Facts were run on Node.js 26.14.0 in
scratch copies outside the repo (4 CPUs); the plan lists what was run and what is
unverified (other Node.js versions, Windows and macOS, the close-callbacks and
pending-callbacks phases as observations, the libuv docs page: HTTP 403).

1. Section list: 15 sections, 6,400 prose words (the Part plan budget): 4.1.1 why this
   matters; 4.1.2 what Node.js is; 4.1.3 V8 inside Node; 4.1.4 libuv, handles, requests,
   the thread pool and what keeps the loop alive; 4.1.5 the event loop phases; 4.1.6
   `setImmediate` and `setTimeout`; 4.1.7 `process.nextTick`, microtasks and starvation;
   4.1.8 event loop delay and utilization; 4.1.9 a first CPU profile; 4.1.10 lab A (the
   `server` package, the core import, the scripts); 4.1.11 lab B (the loop probe); 4.1.12
   clinic; 4.1.13 exercises; 4.1.14 interview and quiz; 4.1.15 summary and answer key.
   Mapping as 3.10 and 3.11 (seven core sections plus one, two labs, one questions file,
   one answers file).
2. Core import decision (Part plan section 6 required it): the `server/` package imports
   the core by self-reference (`"acme-orders"`, the `exports` map) for the public API and
   by `#lib/*` (the `imports` map already in `package.json`) for library helpers that
   `exports` does not publish (`retry`, `lru-cache`, `event-bus`). It never uses a
   relative path into `../../src`. Evidence (run in a scratch copy of `acme-orders`):
   all four spellings work under `node` and `tsc -p server`; a relative path compiles and
   runs, so nothing stops it from reaching internals; a name the public API lacks fails
   with `SyntaxError ... does not provide an export named` (node) and `TS2724` (tsc); a deep
   path into `src/` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED` and `TS2307`. A later
   chapter that needs a core module that is neither exported nor in `lib/` adds a named
   export to `src/index.mts` and the contract list in `src/index.test.mts` (deliberate,
   tested) and says so in its plan.
3. Deviation from Part plan section 3.1: JIT tiers and deoptimisation are not owned by
   4.1. Section 1.9.5 already teaches them (glossary rows `JIT tiers`, `deoptimization`,
   `hidden class (shape)`, `inline cache (IC)`). 4.1.3 cross-references 1.9.5 and adds only
   what is Node-specific (V8 flags pass through, the optimizing compile runs on a worker
   thread, `--v8-pool-size`, the heap limit forwarded to Chapter 4.11).
4. Added to the Part plan's 4.1 creates column: `server/test/core-import.test.mts` and
   `server/bin/loop-demo.mts` (the demonstration needs `createPricer`; examples may not
   import the core). Test counts: 306 baseline; 307 after 4.1.10; 310 after 4.1.11
   (prototype run: 310 of 310, `npm run typecheck` clean with `tsc -p server`). The two
   shared edits are exactly `"typecheck": "tsc && tsc -p web && tsc -p web-next && tsc -p
   server"` and the test glob `{src,web,web-next/test,server}/**/*.test.*`.
5. Terms: the Part plan's 4.1 rows (minus JIT tiers) plus handle and request (libuv
   sense), what keeps the loop alive, `beforeExit` (the Part plan gives `process.on("exit")`
   to 4.8) and `process.getActiveResourcesInfo` (named). Glossary: the new row is `binding
   (Node.js sense)` because `binding (let, const, var)` (1.1.3) exists.
6. The probe's convention: `monitorEventLoopDelay` in its default interval mode records the
   time between ticks, so an idle loop reads the resolution (10 ms, observed 10.1 ms); the
   lab probe subtracts it. Observed `reset()` behaviour: a block that starts immediately
   after `reset()` is not recorded (an inference from runs, not stated by the docs); the
   lab's test sleeps first. `samplePerIteration` (v26.5.0) is shown once and flagged.
7. Observations that contradict folk rules are printed as observations (26.14.0, Linux, 4
   CPUs): `setImmediate` before `setTimeout(0)` from the main module in 39 of 40 runs;
   `nextTick` before a promise reaction at the top of an ES module; the `readFile`
   callback before the main module's `setImmediate`.
8. Probe ports start at 3601 (assignment in the plan). The thread listing reads `/proc`
   and is declared Linux-only in 4.1.1. Probe scripts wait for a specific curl pid (a bare
   `wait` also waits for the server) and kill the server's process group.
9. 4.1.5 (2026-12-20): the phase demo is a new probe, phases.mts, run from a poll-phase callback (socket connect); plan fact 11 (between.mts) is not used. A socket destroy()'s 'close' was observed after setImmediate, so close callbacks are observed; pending callbacks and idle/prepare are only named from the guide.
10. 4.1.6 (2026-12-20): the `setTimeout(0)` against `setImmediate` counts are re-run and saved (`probe-immediate.sh`, two runs); they vary between runs (ES module 39/1 then 38/2; CommonJS 36/4 then 37/3; I/O callback 40/40 both), so the book quotes saved counts and says no count is a promise. The CommonJS main is `race.cts` (a `.cts` file, added to `examples/tsconfig.json` include as `4.1/**/*.cts`), not the plan's `race.cjs`. The 1 ms minimum and the `Date.now()` timer measurement were not re-run and are not taught as results.
11. 4.1.7 (2026-12-20): top-level order was run in an ES module and CommonJS (`top.mts`, `top.cts`): `nextTick` first in both on 26.14.0, which contradicts the process page's ES module claim; the book reports both and picks no side. The immediate starvation run read 10 ms (plan fact 13 said 9 ms), so the book quotes the saved 10. Probe `probe-ticks.sh`, two runs.
12. 4.1.8 (2026-12-20): the section's own scripts (delay-elu, per-iter, blocked-server, reset-trap; probe-loop.sh, probe-reset.sh, two runs each) replace plan facts 14 to 17's numbers, which differed slightly (ELU 0.498 against 0.501; worst delay 501 against 496 ms; per-iteration counts 9 and 4 against 14 and 2). The `reset()` effect is stated as observed with the docs silent; the plan's probe2 to probe6 are not recreated. A perf_hooks docs sentence (samples include the resolution) agrees with the idle reading; no contradiction.

13. 4.1.11 (2026-12-20): the demo and the probe tests sleep before a block that follows `report()` (the reset trap showed up in the first demo draft: `samples 0`). Plan fact 18/19 numbers differ from the saved runs (blocked p99 638 to 712 against 673/689; utilization 0.95 against 0.93; sliced samples 42 or 43 against 43); the book quotes only `probe-lab-b-output*.txt`. The demo takes optional arguments (slice size, `immediate` or `sleep0`) so the what-ifs are runs of the same file. Counts: 310 with `npm test`, 4 with plain `node --test server/test/`.
14. 4.1.12 (2026-12-20): the clinic's flaky-test case asserts `immediate` before `timeout` (the order the runs show most often) instead of the plan's `timeout`-first, which the runs contradict; scripts are self-contained in `examples/4.1/clinic/` (examples cannot import the core). The warm-up server reads the delay histogram when `/stats` is asked, not inside the stalled handler. Plan numbers (fact 10, 15) are not quoted; only the saved clinic runs.
15. 4.1.13 (2026-12-20): exercise starters hold a check script each (`check-NAME.mjs`, `SOLUTION=1` switches to the solution folder) and `run-all.sh` runs starters then solutions. `ex-alert` lives in examples (LoopReport type copied, acme-orders untouched) and is checked by five mutants of `isDegraded` that the reader's tests must kill. `ex-tiers` uses an optional property (`wrong map`, re-traced on 26.14.0) instead of 1.9.5's key-order case, and greps `bailout.*lineTotal` because plain `grep -c bailout` varies between runs. `ex-slice` solution uses a 10 ms slice (p99 under 2 ms); 15 and 20 ms sit near the 40 ms limit in some runs.

## 2026-12-20: 4.1.14 intended answers (for the 4.1.15 writer)

Files are under `examples/4.1/` and were checked against the section text and the saved
output. Do not state the ES-module against CommonJS top-level `nextTick`/promise order as
settled (decision 11): `top.mts` and `top.cts` both printed `nextTick, promise, microtask`
on 26.14.0, which contradicts the process page; report both. Bailout and thread facts
below are Linux, Node.js 26.14.0, 4 CPUs.

Interview (4.1.14 numbering):

1. Made of (4.1.2, `probe-what-node-is-output.txt`): one process embedding V8 (JavaScript
   engine: parses, compiles, runs, heap), libuv (loop and async I/O), the core modules
   (`node:fs`) and the bindings (C++ layer to V8, libuv, OS); a native addon is a `.node`
   file. Follow-up: keys `node`, `v8`, `uv`, `openssl`, `modules`, `napi` (31 keys);
   values `26.14.0`, `14.6.202.34-node.58`, `1.52.1`, `3.5.9`, `147`, `10`.
2. Threads (4.1.2, same file): the JavaScript is single-threaded, the process is not.
   At start 7 threads: `DelayedTaskSche`, `SignalInspector`, `node-MainThread`,
   `node-V8Worker x4`; after one `readFile` 11: plus `libuv-worker x4`. With
   `--v8-pool-size=1`: 4, then 8.
3. Pool (4.1.4, `probe-libuv-output.txt`; full list is Chapter 4.2, say so): file reads
   ran on `libuv-worker` threads; sockets in the HTTP server did not. Follow-up:
   `net-server.mts` printed `libuv workers: 0`, `0`, `4` (two plain requests 0; `/file`
   4). `UV_THREADPOOL_SIZE=2` gave 2 workers after eight reads.
4. Phases (4.1.5, `probe-phases-output.txt`): timers, pending callbacks, (idle and
   prepare, internal), poll, check, close callbacks. Follow-up: from the poll callback
   the order was `nextTick` (not a phase), check (`setImmediate`), close (socket
   `'close'`), then timers, then poll (`readFile`). Not observed: pending callbacks,
   idle and prepare. 30-run counts: 28 as above, 2 with `readFile` before the timer;
   rely only on check before close.
5. Immediate (4.1.6, `probe-immediate-output.txt`): in the poll phase the next stop is
   check, so `immediate` first by construction; from the main module the loop reaches
   timers first and a 1 ms timer fires only if 1 ms passed, so it varies. Follow-up
   (40 runs, first line): `race.mts` 38 immediate / 2 timeout, `race.cts` 37 / 3,
   `race-io.mts` 40 / 0 (run 1 file: 39/1, 36/4, 40/0). The guide calls the main-module
   order "non-deterministic".
6. Order (4.1.7, `probe-ticks-output.txt`): after each callback the nextTick queue
   drains fully, then the microtask queue; ticks queued by ticks run before any promise.
   Output: `sync, tick A, tick D, tick inside tick A, promise B, microtask C, promise
   inside tick A, promise inside promise B, tick inside promise B`. Follow-up: `tick
   inside promise B` printed last: the tick queue is drained before microtasks start, so a
   tick queued by a microtask waits for the next round; `promise inside tick A` ran with
   the microtasks, after all ticks. Same nine lines as CommonJS (`ticks.cts`).
7. Starvation (4.1.7, same file): a self-re-queuing tick (or microtask) never lets the
   loop reach timers. Follow-up: `nextTick` timer ran after 300 ms, `microtask` after
   300 ms (301 in run 1), `immediate` after 10 ms. CPU is busy in all three, so
   only delay tells them apart (4.1.8, 4.1.12 case 1).
8. Delay and ELU (4.1.8, `probe-loop-output.txt`): delay = how late a timer-driven
   check ran (histogram of ns, `monitorEventLoopDelay`); ELU = share of time outside
   the event provider (`epoll_wait`), i.e. running callbacks. A loop can be full and
   late, or full and on time (bus picture). Follow-up: idle reads about the resolution,
   10 ms: `min=10.08 mean=10.19`, because the docs say samples include it (a probe
   subtracts it; the lab does).
9. Mean (4.1.8, same file): `5 x 50 ms blocks: elu=0.498 min=10.09 mean=18.51 p99=60.46
   max=60.46`: the mean (18.51) hides the 50 ms spike (max/p99 60.46 = block plus
   resolution). Run 1 printed elu 0.503, max 59.51.
10. Finding the block (4.1.8 and 4.1.9, `probe-cpu-prof-output.txt`): delay and
    utilization say busy, a profile says with what. Flag `--cpu-prof` (`--cpu-prof-dir`)
    writes a `.cpuprofile`; `top-self.mts` printed `nodes=135 samples=904`, `fib:1 876
    samples (96.9%)` (run 1: 762 of 793). Flame graphs are Chapter 4.10.
11. Core import (4.1.10, `probe-lab-a-output.txt`): by package name (`acme-orders`, self-
    reference), the helpers `exports` does not publish through `#lib/*`; never a relative
    path, because `../../src/index.mts` works and so nothing stops a reach into
    `../../src/orders/pricing.mts` (contract of `src/index.mts` lost). Follow-up: the
    relative spelling `"../../src/index.mts"` ran (node: function, tsc exit 0).
    `acme-orders/src/lib/retry.mts` gave `ERR_PACKAGE_PATH_NOT_EXPORTED` (tsc TS2307);
    `priceOrder` by name: SyntaxError (tsc TS2724).
12. Tiers (4.1.3 `probe-v8-output.txt`; 4.1.13, 1.9.5 owns bailouts;
    `exercises-output.txt`): a bailout line starts `[bailout (kind: deopt-eager, reason:
    ...)` and names the function and reason: V8 abandoned optimized code. `ConcurrencyMode::
    kConcurrent` = marked on the main thread, compiled on a `node-V8Worker` thread;
    `--single-threaded` printed `kSynchronous` (also kConcurrent with `--v8-pool-size=1`).
    Follow-up: `lineTotal` reason `wrong map` (optional property present in only some
    objects; starter: `sum: 3009000; bailouts for lineTotal: 1 (reason: wrong map)`,
    solution 0). A re-run of the trace printed also two OSR/feedback bailouts of the main
    function (`prepare for on stack replacement (OSR)`, `Insufficient type feedback for
    compare operation`), so only the `lineTotal` grep is stable. Note: 4.1.13 prints no
    bailout line, the answer key prints it.

Quiz (4.1.14 numbering):

1. `examples/4.1/quiz/order6.mts`, run twice (`quiz/probe-quiz-output.txt` and
   `-run1.txt`, identical; 20 extra runs all the same): `S`, `N`, `P`, `T`. The
   callback body runs, then ticks, then microtasks (4.1.7), then the timer in the next
   iteration (4.1.5, 4.1.6). A 6-line callback, so no main-module ambiguity.
2. 11 threads, 4 `libuv-worker` (4.1.2, `probe-what-node-is-output.txt`).
3. 2 (4.1.4, `probe-libuv-output.txt`: `after 8 reads: 2 workers`; default 4).
4. `[]`; the API lists the active resources it reports (`Timeout`, `Immediate`); the
   request is not listed (`mixed: [ 'Timeout', 'Immediate' ]`, 4.1.4).
5. First `not a phase: nextTick`, last `poll: readFile callback` (4.1.5; full order:
   nextTick, check, close, timers, poll; the last two can swap in about 2 of 30 runs).
6. 300 ms (nextTick), 300 ms (microtask; 301 in run 1), 10 ms (immediate) (4.1.7,
   `probe-ticks-output.txt`).
7. The one-go run hurts: `delayP99Ms 638.02` against `21.2` (equal utilization 0.95
   says only busy). Source: `probe-lab-b-output.txt`, demo run 2 (blocked 639 ms,
   sliced 697 ms). 4.1.8 and 4.1.11. Do not explain `samples` beyond the printed counts
   (3 against 43).
8. 40 of 40 (4.1.6, `probe-immediate-output.txt` and `-run1.txt`: both 40).
9. `fib:1 876 samples (96.9%)` from `probe-cpu-prof-output.txt` (run 1: 762 of 793, about
   96%); 4.1.9.

## 2026-12-20: Section 4.1.15 (summary and answer key)

- The answer key prints the `lineTotal` bailout line from a saved run (`examples/4.1/tiers-bailout.sh`, output and run 1, identical), with addresses and trailing fields cut by `sed` and the line broken for the 90-character limit; the counts 1 (starter) and 0 (solution) come from the same file. Only the `lineTotal` grep is stable.
- Q4 of the interview gives the 30-run counts (28 and 2) from `probe-phases-repeat-output.txt`; the top-level ES module against CommonJS order of `nextTick` and promise is not given a single answer (decision 11).
- The `ex-slice` what-if at 15 ms differs between saved files (15.5 to 29.5 ms); the key says so and gives 10 ms as the solution.
- Reading list: the libuv design page is the only link marked not fetched; the Maglev post counts as fetched through Section 1.9.5. Code excerpts in the key are limited to `isDegraded` and `makeLine` to stay inside the chapter's size; the other solutions are named files.

## 2026-12-20: Chapter 4.1 review fixes (reviews/chapter-4.1.md, Resolution table)

Supersedes decision 11 of the Chapter 4.1 plan entry (ES module top-level order reported
as contradicting the docs, no side picked) and decision 9 (`between.mts` dropped).

- `between.mts` is back: the microtask drain after each callback is shown (a tick and a
  promise queued by `timer 1` run before `timer 2`), not asserted.
- Top-level order in an ES module is reported as two regimes on 26.14.0: without `await`
  ticks first, with a top-level `await` promises first (the process page's order). The
  cause (async module evaluation) is stated as untested; a `-e` module printed `promise`
  first without `await`, so the book still says to rely on neither.
- `getActiveResourcesInfo()` depends on where stdout goes: file `[]`, pipe `PipeWrap`,
  pseudo-terminal `TTYWrap`. The examples filter both names and say why; the quiz asks
  which of the three resources `mixed` listed. Clinic probe not re-run (the filter does
  not change its piped output).
- The reset-trap blind spot is "a few milliseconds" (0 of 20 at 0 ms, 17 to 19 of 20 at
  1 ms, 20 of 20 from 3 ms, `reset-gap.mts`), not 30 ms; 30 ms stays the lab's safe sleep.
- Delay definition: how late the loop is; in interval mode the histogram stores the
  resolution plus the lateness. The maximum is the block plus up to one resolution.
- Immediate starvation prints 9 or 10 ms (30 runs: 14 and 16); the book says "about 10".
- `ex-tiers` solution keeps `?? 0` (starter and solution differ only by the factory).
- `probe-lab-a.sh` step 5 now runs the real project with Lab B, so it prints 310; the
  scratch copy still prints 307. Lab files carry the `// file:` title line like every
  other acme-orders file, so book blocks and files are byte-identical.
- Not added: a realistic Acme Orders example in each of 4.1.2 to 4.1.7 (budget); nine
  small example files stay unprinted in the book (each is explained by its output).

## 2026-12-20 — Chapter 4.2 plan (course/plans/chapter-4.2.md, approved automatically)

Approval was automatic by standing delegation from the author (`Status: approved
(automatic, 2026-12-20)`). Written on branch `claude/part-04-nodejs`. Facts were run on Node.js 26.14.0 in
scratch folders outside the repo (4 CPUs), each probe at least twice; the plan lists what
was run and what is unverified (other Node.js versions, Windows and macOS, the libuv docs
page: HTTP 403, how `fs` and `zlib` split pool jobs, `dns.resolve*` under a full pool).

1. Section list: 15 sections, 6,400 prose words (the Part plan budget): 4.2.1 why this
   matters; 4.2.2 CPU-bound and I/O-bound; 4.2.3 the libuv thread pool and what happens
   when it is full; 4.2.4 worker threads; 4.2.5 messages and the structured clone; 4.2.6
   the transfer list; 4.2.7 `SharedArrayBuffer` and `Atomics`; 4.2.8 errors, exit codes and
   `resourceLimits`; 4.2.9 a worker pool; 4.2.10 lab A (worker and pool); 4.2.11 lab B
   (measure with the loop probe); 4.2.12 clinic; 4.2.13 exercises; 4.2.14 interview and
   quiz; 4.2.15 summary and answer key. Mapping as 4.1 (eight core sections, two labs, one
   questions file, one answers file).
2. **Finding, affects a completed chapter:** the sandbox environment has
   `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`. The worker_threads docs say
   `--max-old-space-size` overrides `resourceLimits.maxOldGenerationSizeMb`; observed: a
   worker with a 32 MB limit used 7.5 GB of heap before `ERR_WORKER_OUT_OF_MEMORY` (8 to 10
   s; one probe was killed with exit 137), and with the variable unset it stopped at 23 MB
   in 80 to 96 ms. The same variable is the source of the "default heap limit 8288 MiB" that
   Section 4.1.3 prints (with `NODE_OPTIONS` unset `heap_size_limit` is 2144 MiB on the same
   16 GB, 4 CPU machine). 4.1.3 and its saved output (`examples/4.1/probe-v8-output.txt`) are
   therefore wrong about the default; closed chapters are not edited by a plan, so this is
   reported to the author for the next 4.1 review pass (fix: say the default is
   machine-dependent and that the printed 8288 came from `NODE_OPTIONS`, or re-run with
   `env -u NODE_OPTIONS`). Rule for Part 04 from here: any probe that sets a memory limit or
   prints a heap limit runs as `env -u NODE_OPTIONS`, and no test in `npm test` depends on a
   worker reaching a limit (the test runner inherits the reader's `NODE_OPTIONS`).
3. Deviation from Part plan section 4 (`node:crypto` "never"): 4.2.3 and 4.2.13 use
   `crypto.pbkdf2` once as a stand-in for a 190 ms pool job, with one clause that
   `node:crypto` is Part 08's. Reason: `fs.readFile` and `zlib.gzip` jobs finished together
   rather than in waves (fact 3) and `dns.lookup` is too fast; only `pbkdf2` shows the
   queue. No hashing advice is given.
4. Deviation from Part plan section 3.1 (`node:os` owned by 4.5, no earlier mention):
   4.2 calls `os.availableParallelism()` (pool size and the core count the Part plan
   requires worker chapters to print) with "`node:os` is Chapter 4.5" and defines nothing.
5. Added to the Part plan's 4.2 creates column: `server/bin/price-demo.mts` and
   `server/test/fixtures/flaky-worker.mts`; tests grow from three to seven (same totals; a
   bad line rejects and the worker lives; a crash rejects with `cause` and the worker is
   replaced; `resourceLimits` reach the worker; queue shape; `close()`; loop delay against
   in-place work). Test counts: 310 baseline; 316 after 4.2.10; 317 after 4.2.11
   (prototype run: 317 of 317 under `tsx`, `npm run typecheck` clean). No `package.json`
   change (the glob and `tsc -p server` came in 4.1.10).
6. Pool design (binding for the lab): fixed size (default `availableParallelism()`),
   unbounded FIFO queue, one job per worker, `run(orders)` resolves to a transferred
   `Float64Array` of totals, a pricing error rejects only that job (error name and message
   copied across: errors in a message become plain objects), a crashed worker rejects its
   job with the error as `cause` and is replaced up to `maxRestarts` (default 3), `close()`
   rejects queued jobs and terminates all workers, `workerUrl` is a test seam, the worker
   builds its pricer from a plain `PricingPolicy` because functions cannot be cloned.
   The Part plan's "transfers a buffer" is met by the result; Chapter 4.3's plan must change
   the input to a transferred frame and edit `price-pool.mts` and `price-worker.mts`.
7. Test rule learned from the prototype: attach every `assert.rejects` for a rejection that
   a call will cause **before** that call (a `close()` that rejects the queue produced an
   unhandled rejection and a failed test when the handler came after `await pool.close()`).
   It is clinic case (d) in 4.2.12.
8. Measured results the book will print (ranges, one machine, 4 cores; re-run by the
   writers): 400,000 one-line orders in place 2.5 to 2.9 s with event loop delay of the same
   size; sliced with `setImmediate` 2.6 s, delay max 19 to 32 ms, utilization 0.98; pool of 4
   workers 0.84 to 1.2 s, utilization 0.11 to 0.14, delay max 5.7 to 7.8 ms; a pool of 1 is
   slower than in place (3.2 s) and a pool of 8 is no better than 4. The book reports these as
   observations, including that they contradict the folk rule "more workers is faster".
9. Terms: the Part plan's 4.2 rows plus two amendments, `pool saturation (libuv)` (4.2.3)
   and `lost update` (4.2.7); 15 glossary rows in all. `main thread` (3.10) is the browser
   sense; 4.2.4 says "main thread of the Node.js process" without a new row.
10. Ports 3611 to 3614 are reserved and unused (all examples listen on port 0 or open no
    socket). The libuv docs page was tried once through the proxy (HTTP 403) and is "not
    fetched" in the book; the Node.js `worker_threads`, `cli`, `dns` and `os` pages were
    fetched and read (the plan's Docs section lists what was read).

## 2026-12-20: Chapter 4.1 correction: the default heap limit (NODE_OPTIONS)

1. Section 4.1.3 printed `heap limit 8288 MiB` as the default. The sandbox sets
   `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`, which overrides the default
   (8192 plus 96 MiB reported by `heap_size_limit`). With `env -u NODE_OPTIONS` the limit
   is 2144 MiB (16 GB RAM, 4 CPUs; two runs each); with `--max-old-space-size=64` it is
   160 MiB with or without the variable (the command-line flag wins); with
   `NODE_OPTIONS=--max-old-space-size=512` it is 608 MiB.
2. Fixed: `examples/4.1/probe-v8.sh` runs its heap-limit lines under `env -u NODE_OPTIONS`
   and adds one line showing `NODE_OPTIONS`'s effect; both saved outputs re-run (only the
   declared `took` timings changed). 4.1.3 now prints 2144 and says the default depends on
   the machine's memory and that a `NODE_OPTIONS` setting overrides it. 4.1.3 prose +9
   words; chapter 6,998 prose words (limit 7,000).
3. No other 4.1 section, quiz or answer key used 8288 or a number derived from it. The
   other 4.1 probes do not depend on `NODE_OPTIONS` (the `openssl` hits are the version
   string only; `--use-openssl-ca` only changes the certificate store). Rule from the 4.2
   plan stands: probes that print or set memory limits run with `env -u NODE_OPTIONS`.

## 2026-12-20: Section 4.2.1

1. Version box shortened from the plan's list (no heap-limit number, no libuv pool
   size): the box names the 4 CPUs, Linux-only thread listings and the `NODE_OPTIONS`
   override; the 2144 MiB heap limit lives in the new "Runtime facts checked locally
   (Chapter 4.2)" block of course/versions.md and is printed by
   `examples/4.2/probe-versions.sh` (run twice, identical).
2. The docs facts in that versions.md block (pool size 4, Worker API dates,
   `availableParallelism` dates) are copied from the Chapter 4.2 plan's reading of the
   Node.js pages; this section did not re-fetch them (marked in the block).
3. No plan-versus-run difference found: `nproc`-equivalent 4 and 2144 MiB matched.

## 2026-12-20: Section 4.2.2

1. The plan's regular-expression figures (26 a's 0.5 s, 28 a's 14 s) did not reproduce
   as one process. Fresh process per length (`examples/4.2/regex.mts`, run twice):
   24 a's 875 and 924 ms, 26 a's 3,614 and 3,619, 28 a's 13,966 and 14,305. In one
   process after smaller inputs, 26 a's took 513 ms (scratch probe, not saved; the
   plan's 0.5 s was probably this order effect; cause not investigated). The section
   prints the per-process runs and says one timing cannot be trusted.
2. `culprits.mts` printed different figures from the plan (stringify 38 ms for
   19,022,891 characters against 99 ms: the note text differs); the section prints the
   saved run. The regex rows moved to `regex.mts`.
3. The what-if (an `await` of a resolved promise per iteration) was run: 0 timer ticks in
   200 ms with and without the await (microtasks drain before timers, 4.1.7).
4. The "40 to 49 ms against 21 to 27 ms" process-against-thread figure was not quoted:
   no saved run in this section (Chapter 4.9 owns it). `workers-spin.mts` was run, so
   the workers line is quoted (137 and 139 ms) with a forward reference to 4.2.4.

## 2026-12-20: Section 4.2.3

1. Every quoted figure is from `examples/4.2/probe-pool-output.txt` (run 2; run 1 differs
   only in timings) or `probe-pool-size-output.txt`. Plan figures that no saved run in
   this section backs (300 MB `readFile` at sizes 1 and 4, the 16-job size-16 what-if) are
   not quoted. The cores-are-the-limit point is shown instead by size 8 with 8 jobs
   (all done by 409 ms, about two waves of four cores).
2. `fs` is not run as a bunch example: `zlib.gzip` (`gzip-bunch.mts`, 8 MB) is, because it
   is the smaller run; its bunch (size 1: all eight within 36 ms at about 1.4 s) matches
   plan fact 3. The cause remains an inference ("fits", not run).
3. `dns.resolve4` ENOTFOUND is `resolve.mts`, saved; observed in a sandbox with no resolver.
4. Plan fact 6's 16-job case was dropped; the fact 4 numbers reproduced in shape: the read waited 185, 155, 165 and
   179 ms in four probe runs (the saved run printed 179 and 180 for read and lookup).
5. `six-bytes.txt` is a committed fixture for the canary read.


## 2026-12-20 Section 4.2.4 (worker threads): plan versus run

1. Cost numbers come from `worker-cost.mts` (two runs): 26 to 30 ms to the first message
   and RSS 62 to 63 MB before, 129 MB after; plan fact 7 had 21 to 29 ms and 66 to 136 MB.
   Both are reported in the progress log; the section quotes only the saved run.
2. After `terminate()` the four `WorkerThread` threads were gone but four `node-V8Worker`
   threads remained (plan fact 7 listed them only while workers were live); the section
   says it did not investigate why.
3. `relpath.mts` is saved from two working directories: from `examples/` the string path
   fails with `MODULE_NOT_FOUND`; from `examples/4.2/` it happens to work (no output line).
4. `name`, `threadName`, `await using` and `process.exit()` in a worker were not run in
   this section; the version box says so.

## 2026-12-20 Section 4.2.5 (messages and the structured clone): plan versus run

1. `clone-cost.mts` quotes three sizes (2,000, 20,000 and 200,000 objects); 200,000 took
   54.9 and 47.5 ms in two runs (plan fact 10: 45.6 and 43.5). The 400,000-order batch
   figure and the shared-`lines` claim are not in the section's saved runs, so only the
   shared-reference rule is mentioned, as a docs-level statement, without numbers.
2. Plan fact 21's "a listening port keeps the process alive" was not run in this
   section and is not stated; `unref()` remains unrun.
3. The `Money` example avoids a parameter property (type stripping rejects it:
   `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`); the sender's stack path is printed with the
   working directory replaced by `<cwd>` to stay within 90 columns.

## 2026-12-20 Section 4.2.6 (the transfer list): plan versus run

1. Plan fact 11 timings (copy 254 and 256 ms, transfer 3 and 6 ms) were not quoted; the
   saved runs gave copy 267 and 258 ms, transfer 3 and 2 ms. The shapes (`byteLength` 0,
   `view.length` 0, both `DataCloneError` messages, `c.length` 0) reproduced exactly.
2. The unrun sentence in 4.2.5 ("objects that point at one shared array copy it once per
   message") is about the clone, not the transfer list, so it was left in 4.2.5 and
   remains unrun; flagged for the 4.2 review.
3. "A `Buffer` from the pool is cloned, never moved" is docs-only, marked not run;
   Chapter 4.3 owns it.

4.2.7 (2026-12-20): lost-update counts from saved runs (2.37 to 3.58 million, lower than the plan's 3.65 to 3.95) and atomic cost about four times (plan three) are quoted as saved; wait-notify worker waited 186 ms (plan 172). All waits bounded (5000 ms in the worker, 50 ms on main).

4.2.8 (2026-12-20): section file is 4.2.08-errors-exit-limits.md (plan table name). `w.resourceLimits` read straight after `new Worker` printed -1 for young, old and code range (stack 4); once `online` it printed 96, 2048, 0, 4: the book shows both, the plan's fact 14 only the second. Last sampled heapUsed under a 32 MB limit was 36 MB (plan 23 MB), time about 100 ms (plan 80 to 96): quoted as saved. The NODE_OPTIONS override probe was run once under timeout 20 and finished by itself (ERR_WORKER_OUT_OF_MEMORY, 11 s, 7,504 MB, exit of main 0); it is saved but not a test. A worker's exit code never changes the main process's exit code (main exited 0 in that run). Section 4.2.1's forward reference to the override is satisfied here.

4.2.9 (2026-12-20): the risk flagged in the plan was run: a pool whose last worker is gone and not restartable queued later jobs forever (saved: examples/4.2/dead-pool-unguarded-output.txt, copy without the guards, one run). The example pool rejects with `pool has no workers` both in `run()` (when `slots.length === 0`) and for already queued jobs when the last worker exits; Lab A (4.2.10) should use the same rejection and test it. The example's `error` message is `worker failed` (Lab A: `pricing worker failed`). `stats()` carries `completed` as in the lab plan.

4.2.10 (2026-12-20): Lab A file is `4.2.10-lab-pricing-pool.md` (the plan table and outline). The pool adopts 4.2.9's `pool has no workers` rejection and its test is the last part of test 3 (`maxRestarts: 0`), so Lab A keeps the planned 6 tests (310 to 316, saved). Crash message `pricing worker failed` (the lab plan's), close() ends the running job with `pricing worker exited`. The replacement-worker wait polls `stats().restarts` (bounded, 200 x 10 ms) instead of `sleep(100)`; the flaky worker takes a job name in `orders` and reports `resourceLimits.maxOldGenerationSizeMb` as `totals[0]`. Plain `node --test server/test/` now runs 10 tests (core-import 1, loop-probe 3, price-pool 6); Lab B makes it 11. package.json and README unchanged.

4.2.11 (2026-12-20): Lab B file is `4.2.11-lab-measure-pool.md`. `price-demo.mts` takes two extra optional arguments, `[batch]` and `serial`, for the what-ifs (plan usage was `[workers] [orders]`; defaults unchanged). Plan versus run: pool of 4 delay max reached 20.6 ms in one saved run (plan 5.7 to 7.8), sliced delay max 17.4 to 18.6 (plan 19 to 32), pool of 8 about equal to 4 as planned; the section quotes saved ranges. Test 7 asserts in-place delayMax >= 0.8 x measured block and pooled delayMax < block / 2 with a 60,000-order workload and a pool of 2; 18 of 18 under load, so not weakened. Test count 317; plain `node --test server/test/` runs 11. The book prints only the added test (not the whole test file) in Step 4.

2026-12-20: Section 4.2.12 clinic case c uses the lost-update counter (not the detached
buffer, which 4.2.6 shows). Clinic runs lost more than the plan's 3.65 to 3.95 million
(2.1 to 3.0 million of 4 million); the saved numbers are quoted, not the plan's.

## 2026-12-20 Section 4.2.13 (exercises): layout and what 4.2.15 must say

Layout as 4.1.13: starters in `examples/4.2/exercises/ex-NAME/` with `check-NAME.mjs`
(`SOLUTION=1` switches to `examples/4.2/solutions/ex-NAME/`), `run-all.sh [solutions]`.
Starters are generic (no `acme-orders`). Saved outputs, each run twice and equal after
normalising times and counter totals: `examples/4.2/exercises-output.txt` (+ `-run1`,
starters then solutions) and `examples/4.2/solutions/solutions-output.txt` (+ `-run1`).
All six starters FAIL and all six solutions PASS in both runs. Checks assert shapes only:
transfer ratio >= 5 (runs: copy 85 to 90 ms against send 0 to 2 ms for 64 MB), timeout
rejects within 1 s (51 to 52 ms). Memory-sensitive transfer check strips `NODE_OPTIONS`.
Deviations from the plan: ex-waves uses `pbkdf2` jobs of about 200 ms and a prediction
of wave SIZES (`2 2 2`) not times; ex-clone's five values are Map, Date, a class
instance, a function and an Error (printed as `Object.prototype.toString` tags);
ex-timeout uses one worker so the next job must run on the replacement; ex-canary splits
into `latency.mts` and `saturated.mts` (five mutants: always false, max instead of
majority, `>=` instead of `>`, half counts, empty is saturated); `poolLatencyMs(path)`
takes a path and is only checked for a finite number >= 0, never for timing.

Answer-key content for 4.2.15 (quote `examples/4.2/exercises-output.txt` for starter
failures and `examples/4.2/solutions/solutions-output.txt` for passes):

- ex-waves (4.2.3): wave sizes `2 2 2`; explain: the pool has two threads, so jobs 1 and
  2 start together, 3 and 4 wait for a free thread, 5 and 6 wait again; each wave ends
  one job time (about 200 ms) after the last. Quote the `UV_THREADPOOL_SIZE=2 ... waves.mts`
  lines (job 2: 214 ms, job 1: 216 ms, job 3: ~393 to 422, ... job 6: 620 to 693 ms; the
  times vary, the pairs do not) and `actual waves: 2 2 2`.
- ex-clone (4.2.5): `Map: Map`, `Date: Date`, `Money: Object`, `function: DataCloneError`,
  `Error: Error`; explain: the structured clone copies built-in types (Map, Date, Error),
  flattens a class instance to a plain object (prototype and methods lost, fields kept),
  and refuses functions with a `DataCloneError` thrown by `postMessage` itself.
- ex-transfer (4.2.6): fix `worker.postMessage(buffer, [buffer]);` explain: the copy
  serialises 64 MB and the worker deserialises it; the transfer moves ownership, so the
  sender's `byteLength` becomes 0 and no bytes are copied. Quote starter `copy: 78 ms ...
  send: 76 ms, byteLength after: 67108864` and solution `copy: 90 ms ... send: 2 ms,
  byteLength after: 0` (ratio >= 5 is the check; do not quote a ratio as a result).
- ex-counter (4.2.7): `Atomics.add(counter, 0, 1)`; explain: `counter[0] = counter[0] + 1`
  is read, add, write; two workers read the same value and one update is lost. Quote
  starter totals 2,088,758 to 3,149,486 of 4,000,000 (exercises-output-run1.txt: 2,088,758 to
  3,099,704; exercises-output.txt: 2,387,218 to 3,149,486) and solution `total 4000000` five
  times.
- ex-timeout (4.2.8, 4.2.9): per-job `setTimeout` started at dispatch; on fire set
  `slot.current = null` and `dead = true`, reject with `job timed out after 50 ms`,
  `terminate()` the worker, `spawn()` a replacement, `dispatch()`; clear the timer on a
  message and on exit. Explain: a spinning worker cannot be interrupted from inside, only
  terminated; clearing `current` first means the exit handler cannot settle the job a
  second time. Quote starter `first: resolved after 3029 ms` and solution
  `first: rejected after 51 ms: job timed out after 50 ms`, `second: ok after 37 ms`.
- ex-canary (4.2.3, 4.2.11): `poolLatencyMs` = `performance.now()` around
  `await readFile(path)`; `isSaturated` = false for no samples, else more than half of
  the samples strictly above the limit. Explain each mutant (the solution's seven tests
  kill all five): a boundary sample, exactly half, one slow outlier, empty input. Quote
  starter `mutant ... SURVIVED` x5 and solution `caught` x5, `ℹ tests 7 / pass 7`.

## 2026-12-20 4.2.14 intended answers (for the 4.2.15 writer)

Section 4.2.14 asks questions only, no new code. Each answer below was checked by
opening the saved file named. Files are under `examples/4.2/`. The plan's quiz item
"4 `libuv-worker` after four live workers" did not reproduce: `worker-cost-output.txt`
lists no `libuv-worker` row, so quiz 5 asks for the listing's counts.

Interview (each: answer; follow-up answer):
1. CPU-bound: time spent computing, fix with threads up to the core count (worker),
   slicing, another process; I/O-bound: time waiting on the OS, fix with concurrency, not
   threads. Follow-up: 101 ms and 400 ms (4.2.2; `probe-blockers-output.txt`; 4 workers 139).
2. An `async` function runs synchronously to its first `await`; a spin has none, so it
   blocks. Follow-up: 0 ticks both ways (`await per iteration: false/true ... 0`), a
   resolved promise is a microtask (4.2.2).
3. Pool: all `fs` except watcher and sync calls, async `crypto` (`pbkdf2`, `scrypt`,
   `randomBytes`), `dns.lookup`, async `zlib`; not sockets, timers, `dns.resolve*`
   (4.2.3, CLI and dns docs). Follow-up: read (179 ms) and lookup (180 ms) waited; HTTP
   (17 ms) did not (`probe-pool-output.txt`).
4. The pool is full of other jobs (shared); check pool saturation first, then the disk.
   Follow-up: 5 ms at size 8 (179 ms at size 4; 4 ms alone). The plan's 165 ms is not quoted.
5. Default 4; set `UV_THREADPOOL_SIZE` in the environment before `node` starts; inside the
   program it works only before first pool use and the docs say not guaranteed. Follow-up:
   6 before the first read, 4 after (`probe-pool-output.txt`, `set-size`).
6. Worker: own isolate, loop, heap, module map in the same process, messages only; child
   process: heavier, separate process (Chapter 4.9, statement only); pool: long-lived workers
   plus queue to amortize start-up (4.2.4, 4.2.9). Follow-up: 26.6 to 29.7 ms to first
   message; RSS 62 to 129 MB for four, about 17 MB each (`worker-cost-output.txt`).
7. Copies via structured clone (Map, Set, Date, BigInt, undefined fields, cycles, Error
   with `cause`); refuses functions with a synchronous `DataCloneError`; class instances
   become plain objects; sender pays, grows with size (200,000 objects 54.9 ms) (4.2.5).
   Follow-up: `label` is `undefined`, `instanceof Money` false (`clone-output.txt`).
8. Transfer moves a buffer (sender detached, no copy); shared memory lets both sides keep
   using the bytes but needs `Atomics` (4.2.6, 4.2.7). Follow-up: `byteLength` 0 (and
   `view.length` 0); copy 267 ms, transfer 3 ms for 200 MB (`transfer-output.txt`).
9. `+=` is read, add, write; two threads read the same value and one update vanishes;
   `Atomics.add` does it as one indivisible step. Follow-up: plain 2,524,125 to 3,511,579
   of 4,000,000 in `probe-shared-output.txt` (2,372,902 to 3,583,115 in run1); Atomics
   exactly 4,000,000, about four times slower (187 to 214 ms against 45 to 49).
10. Throw/reject/stack overflow: one `error` then `exit 1`; `process.exit(3)`: `exit 3`, no
    `error`; `terminate()`: `exit 1`, no `error`; normal: `exit 0` (4.2.8,
    `probe-failures-output.txt`). Follow-up: the main process dies with the worker's error,
    exit code 1, and `main is still running` never prints.
11. `resourceLimits` caps the thread's V8 heap and stack (`maxOldGenerationSizeMb`,
    `maxYoungGenerationSizeMb`, `codeRangeSizeMb`, `stackSizeMb`), not external data such as
    `ArrayBuffer`s; `--max-old-space-size` overrides (docs). Follow-up (one run,
    `probe-override-output.txt`): the worker was not stopped until 11,101 ms at 7,504 MB, with
    heap_size_limit 8288 MiB; unset, 108 ms at 36 MB. The key may say only "far later and
    far larger".
12. Wrong for I/O-bound work, tiny jobs (copy and start-up cost more than the work), one
    worker (slower than in place), more workers than cores (4.2.2, 4.2.9, 4.2.11).
    Follow-up: pool of 1 3,301 ms and pool of 8 1,056 ms (`probe-lab-b-output.txt`; 4
    workers 1,064 ms; pool of 1 range 3,228 to 3,301 ms).

Quiz:
1. `online | exit 3`, no `error`, no `message` (`probe-failures-output.txt` row `exit3`).
2. 2 (waves in pairs: `probe-pool-output.txt` line `size 2: 183 184 368 381 552 562 734 759`).
3. 0 (`transfer-output.txt` last line `c.length 0`).
4. The function, with `DataCloneError` ("() => 1 could not be cloned.") thrown synchronously
   by `postMessage`; the others are copied; the class instance arrives as a plain object
   (`clone-output.txt`).
5. None `libuv-worker` (no such row); `WorkerThread x4` (`worker-cost-output.txt`); the
   program read no file, so the pool never started.
6. Lost 1,095,643 (4,000,000 - 2,904,357); `Atomics.add got 4000000 of 4000000, lost 0`
   (`probe-shared-output.txt` run 1).
7. `fs.readFile` and `dns.lookup`; not the socket write, `setTimeout` or `dns.resolve4`
   (4.2.3).
8. A synchronous `TypeError` with code `ERR_WORKER_PATH` (bare name); a path string
   resolves against the working directory, a `URL` is safe (`relpath-output.txt`,
   `relpath-cwd-output.txt`: bare name `ERR_WORKER_PATH`, string path `MODULE_NOT_FOUND`).
9. The second (`0.16`, `94`, `6.56`); utilization (0.99 against 0.16) and `delayP99Ms`
   (2791.8 against 6.56); samples 3 against 94 agrees. Source: `probe-lab-b-output.txt`
   run lines `in place (2795 ms)` and `pool of 4 (1026 ms)`.

## Chapter 4.2 review fixes (2026-12-20)

Fix pass for `reviews/chapter-4.2.md` (32 findings, none rejected). Decisions:

1. Regex tier-up (F-1): the 875/3,614/13,966 ms figures of the first draft were the regexp
   interpreter's first-run times. `probe-fixes.sh` runs each length in a fresh process,
   by default and with `--no-regexp-tier-up`; the book quotes only that saved run (989,
   4,036, 15,982 ms against 147, 556, 2,225; first run 1,036, 4,014, 15,677 against 138,
   555, 2,169). The older `probe-blockers-output.txt` regex lines are no longer quoted.
2. Atomics cost (F-2): `w-count.mts` now reports its own loop time. Inside the workers the
   plain loop took 3 to 12 ms (mean 5.6) and the `Atomics.add` loop 91 to 171 ms (mean 139
   in the second run, 144 in the first): about 25 times. The old "about four times" was
   wall time with four thread start-ups. `probe-shared-output.txt` and `-run1.txt` were
   re-saved, so the totals quoted (2,953,272 to 3,527,711; 2,382,671 to 3,638,483), the
   quiz-6 figure (1,046,728 lost) and the wait-notify lines changed with them.
3. V8 pool threads (F-3): `worker-cost.mts` prints the thread list before any worker; the
   four `node-V8Worker` threads exist then. Worker start-up is now 27.2 to 35.3 ms over two
   runs and RSS 62 to 128 MB (the chapter used 26.6 to 29.7 and 129 MB from the first
   draft's run; the plan said 22 ms and 18 MB). The glossary, 4.2.9 and the key follow the
   saved run.
4. `postMessage` cost (F-10): `transfer.mts` prints when `postMessage` returned (141 ms of a
   270 ms round trip for 200 MB, first run 145 and 272). The "0.8 GB/s" figure is gone.
5. One order per job (F-6): `probe-fixes.sh` runs `price-demo.mts 4 40000 <batch>`; one
   order per job took 1,514 ms in the pool against 302 ms in place (first run 1,504 and
   289); batches of 10 and 100 took 253 and 158 ms. 4.2.2, 4.2.9 and 4.2.11 cite it;
   the earlier "0.2 ms task" was not measured and was removed.
6. Shared arrays (F-8): `share-array.mts`: one `lines` array inside one message stays one
   array (`true`), across two messages it is two (`false`); 200,000 orders sharing one
   array posted in 44.4 ms against 82.7 ms with an array each (first run 42.5 and 77.1). The
   reviewer saw 41 and 131 ms in a scratch run; the book quotes the saved run.
7. Unguarded pool (F-21): `examples/4.2/dead-pool-unguarded/` holds the copy of the pool
   without the two guards and its script; `dead-pool-unguarded-output.txt` (a scratch run)
   was deleted and `probe-fixes-output.txt` holds two runs.
8. Test timeouts (F-23): the seven pool tests take `{ timeout: 30_000 }` through a shared
   `limit` constant. The 4.2.10 listing comes from `probe-lab-a-timeout.sh` (the final file
   minus test 7 and its import, run in a temporary copy that the script deletes); the
   counts (316, 317), the 18 of 18 runs and the Lab B numbers are from the earlier saved
   `probe-lab-a` and `probe-lab-b` runs, which the timeout does not change. 4.2.11 Step 4
   prints the import and test 7 as two `excerpt` blocks.
9. Word budget: the fixes added about 770 words; cutting the six-questions paragraph, the
   `zlib` paragraph and gzip run (4.2.3), the piscina and `AsyncResource` sentence, the
   opening summary of 4.2.15 and many sentences kept the chapter at 6,989 prose words (cap
   7,000). The `gzip-bunch.mts` example stays in the repository (not quoted).
10. For Chapter 4.3's plan (F-26): add a second entry point beside `run`, for example
    `runFrame(frame: ArrayBuffer)`, which transfers the input; make `price-worker.mts`
    accept both messages and extend `flaky-worker.mts`; leave `PriceRequest.orders`,
    `run(orders)`, the seven tests, `price-demo.mts` and the saved 4.2 outputs valid. 4.2.10's
    Pitfalls now says "Chapter 4.3 adds a second input, a transferred frame". 4.3 must define
    `Float64Array` and typed arrays before or when it explains the reply type.
    `course/plans/part-04.md` rows were not edited.

## Chapter 4.3 plan (2026-12-20)

Plan: `course/plans/chapter-4.3.md` (approved automatically). Decisions:

1. Section list: 14 sections (why; `ArrayBuffer`/views/`Buffer`; encodings and UTF-8;
   hex/base64/base64url and chunk splits; endianness and `DataView`; allocation and
   pool; length-prefixed frames; buffers across threads; lab A frame codec; lab B
   cursors and `runFrame`; clinic; exercises; interview and quiz; summary and key).
   Mapping as 4.1 and 4.2. Budget 6,200 prose words (Part plan 6,400; the cap 7,000 is
   kept as headroom for review fixes after 6,989 and 6,991 in the last two chapters).
2. Deviation from the Part plan and the task text: **`Buffer.poolSize` is 65,536 on
   Node.js 26.14.0** (docs: raised from 8,192 in v26.3.0); the observed pooled
   `ArrayBuffer` is 65,600 bytes. The chapter says so with `::: version`.
3. Test baseline is 317 after 4.2 (the Part plan's 306 + tests is superseded); 4.3
   ends at 329 (Lab A 323, cursor tests 326, pool tests 329; prototype ran 329 of 329
   three times, typecheck exit 0).
4. `price-pool.mts`, `price-worker.mts` and `flaky-worker.mts` change (a second entry
   point `runFrame(frame: ArrayBuffer)` beside `run`, as "Chapter 4.2 review fixes" point
   10 asked); `run`, `PriceRequest`, the seven 4.2 tests and `price-demo.mts` stay as
   they are and the new tests go in `price-pool-frame.test.mts`, so the 4.2 probes and
   saved outputs stay valid. The pool now rejects one job when `postMessage` throws a
   `DataCloneError` instead of throwing inside a message handler.
5. The 4.2.6 claim "a pooled Buffer is cloned, never moved" was run: confirmed
   (`DataCloneError: Cannot transfer object of unsupported type.`); additionally the
   whole 65,600-byte slab is cloned and the worker receives a `Uint8Array`, not a
   `Buffer`. 4.2 is closed and not edited (its sentence is correct).
6. "Binary is faster" is not claimed: `runFrame` was not faster than `run` for the 4.2
   workload (about 1,100 to 1,160 ms against 960 to 1,110 ms; frame 3x smaller than JSON,
   built in JavaScript slower than `JSON.stringify`). The lab reports it.
7. Term amendments: `mojibake`, `DataView`, `base64 / base64url`, `opaque cursor` (17 glossary
   rows in all). `node:crypto` only named (`randomBytes`, `randomUUID`); `os.endianness()`
   once with "Chapter 4.5"; `Blob`, `File`, `transcode`, `isUtf8` at most one line each.
8. The stale-memory demonstration prints counts of non-zero bytes only (never a dump).
9. Ports 3621 to 3624 reserved, none expected to be used (no server in the chapter).

## Section 4.3.3 (2026-12-20)

1. The docs for `TextDecoder` and `TextEncoder` options (`fatal`, `ignoreBOM`, `stream`,
   `encodeInto`) are on nodejs.org/api/globals.html (v26.15.1), not util.html, which lists
   only deprecated aliases. Chapter 4.3's "not read" note for them is resolved; later
   sections cite the globals page.
2. Plan fact 8 differed in form only: the BOM example prints character counts (1, 2, 2),
   not the strings, to keep the BOM visible in the saved output.
3. `buffer.transcode` was left out of 4.3.3 (word budget); the plan allowed one line.

2026-12-20 (4.3.4):
1. `btoa`/`atob` left out: the docs fetches did not reach them (two tries), and the plan allowed the trim. `Uint8Array` base64/hex methods: typeof printed only.
2. The concat-in-a-loop cost run (fact 14) was not done here (word budget); it remains available to the clinic (4.3.11).
3. `TextDecoder` `stream: true` was not introduced in 4.3.3; 4.3.4 introduces it.

2026-12-20 (4.3.5):
1. The pooled-`DataView` pitfall prints booleans (`byteOffset > 0`, `value === 1`), not the garbage value (fact 12: it differs per run). `readDoubleBE`/`swap16` (facts 11) were not included (word budget).

2026-12-20 (4.3.6):
1. Plan fact 6 (8 GiB `alloc`) not repeated or taught; plan's `leak.mts`/`mem.mts` names became `stale.mts`/`memory.mts` with `pool.mts` carrying the retention run. Non-zero counts were 8,372 in both runs (plan: 9,578 and 9,263): the section says the count is not guaranteed.
2. Docs contradict themselves on the pool threshold ('less than' versus 'less than or equal to' half); run agrees with 'less than'. The `alloc` against `allocUnsafe` cost was measured (1 MiB, filled, inside the loop): about 7 to 10 ms per 200 loops, stated as one host's observation.
3. Concat-in-a-loop cost run stays deferred to the clinic 4.3.11.

2026-12-20 (4.3.7):
1. The toy frame uses a `u32` big endian length (the lab codec's header) instead of the plan's `u16`, so the example shape matches Section 4.3.9; saved as `frame-toy.mts` plus `frame-run.mts` (parser and run split), with a 1,024-byte cap.
2. The parser concatenates only when held bytes reach the needed count (collect, then concat once); the cost of concat in a loop is still deferred to the clinic 4.3.11.
3. Seeded random piecings use a small LCG (seed 43) written in the example; the 'every offset' loop is the section's testing advice.

2026-12-20 (4.3.8):
1. Section 4.2.6 marked 'a pooled Buffer is cloned, never moved' as 'not run' (docs only). Section 4.3.8 runs it (`thread-buffers.mts`, two identical runs) and confirms it; 4.2 is closed and not edited, and 4.3.8 cross-references 4.2.6 instead.
2. Plan offsets (2,024, 2,344) differ from the run (1,608, 1,864): the pool offset depends on what the script allocated earlier. Only the saved run is quoted.
3. The 'worker re-wraps with Buffer.from(ab)' and 'detached true for an ArrayBuffer' points are stated from Section 4.2.6 and the worker run; the `detached` property was not re-run here.

2026-12-20 (4.3.9):
1. Plan fact 21 left the cast problem open; decided: `toFrame(buf: Buffer): ArrayBuffer` is exported from `order-frame.mts` (checked narrowing with `instanceof ArrayBuffer`, returns the buffer's own `ArrayBuffer` when it is exact, otherwise a copy). Tested in tests 2 and 6 (both paths); the prototype used casts. Section 4.3.10 uses it instead of `frameOf`/`as ArrayBuffer`.
2. The byte test has two hand-derived fixtures (empty order, one-line order) in one test; still six tests, `npm test` 323 (317 + 6), confirmed by a saved run.
3. A later test (id over 255 bytes) is not written: the guard exists in `writeOrder` but no test covers it; the section says so. Concat cost of `createFrameDecoder` not measured (clinic 4.3.11).

2026-12-21 (4.3.10):
1. Plan fact 17 reproduced in shape, not in numbers: `run` 872-1,041 ms (plan 959-1,108), `runFrame` alone 874-996 ms, frame encoding 163-192 ms (plan 142-182); encode + `runFrame` 1,037-1,186 ms, slower in all four saved rounds. The JSON batch is 453,891 B as in the plan; the frame of orders 0-4,999 is 138,890 B (the plan's 148,590 was 5,000 x the 400,000-order average; ids in the first batch are shorter). JSON, frame, clone and postMessage timings are one timing per run, so quoted as ranges. The section states "not faster"; the cause (pricing dominates) is marked an inference.
2. The "without the guard" run uses a script (guarded, unguarded, unguarded with an `uncaughtException` handler) instead of the test file: the unguarded test file did not finish within 120 s in a first probe (`timeout` exit 124; saved output was overwritten, not quoted). Result: uncaught `DataCloneError`, exit 1; with a handler the slot stays busy and two jobs never settle.
3. `dispatch` was restructured (`while` per slot) and `run`/`runFrame` share a `submit` helper; a plain `try`/`catch` would have stranded the next queued job after a refused one (test 2 covers it). `Job` now holds `request` (`PriceRequest | FrameRequest`). `run`, `PriceRequest`, `PricePool`'s existing members and the seven 4.2 tests are unchanged and passed.
4. Tests use `toFrame` (decision 4.3.9): no `frameOf` cast helper; the tests' local `frameOf(batch)` only builds a frame from lines. The pooled-buffer test narrows `Buffer#buffer` with `instanceof ArrayBuffer`.
5. The cursor test also covers a non-canonical spelling (same bytes, other last character), so all four checks are reached (the plan's list never reached check 2). Ten damaged inputs; the four prints are saved in the probe.
6. Test count 329 (323 + 3 + 3), confirmed; `node --test server/test/` runs 23 tests (the server directory only).


## 2026-12-21 Section 4.3.12 (exercises): layout and what 4.3.14 must say

Layout as 4.2.13: starters in `examples/4.3/exercises/ex-NAME/` with `check-NAME.mjs`
(`SOLUTION=1` switches to `examples/4.3/solutions/ex-NAME/`), `run-all.sh [solutions]`.
Saved outputs, each run twice and byte-identical (nothing varies): `examples/4.3/
exercises-output.txt` (+ `-run1`, starters then solutions) and `examples/4.3/solutions/
solutions-output.txt` (+ `-run1`). All six starters FAIL (`exit 1`) and all six solutions
PASS (`exit 0`). Deviations from the plan: ex-base64url uses `-__-AQ` and `-_9-AQ`;
ex-chunks uses the 19-byte text `Zoë pays 5€ 🙂` and both decoders; exercises 3, 5 and 6
carry a reduced codec copy (`codec.mts`, `codec.test.mts`: no currency, `encode(order)`
and `decode(bytes)` returning `{ orders, consumed }`, 3 base tests) because examples
cannot import acme-orders. The checksum covers the body bytes before it and sits at the
end of the body (the length prefix counts it); the length prefix is not covered.

Answer-key content for 4.3.14 (quote `examples/4.3/exercises-output.txt` for starter
failures and `examples/4.3/solutions/solutions-output.txt` for passes):

- ex-u16 (4.3.5): `writeUInt16BE`/`LE` and `readUInt16BE`/`LE` chosen by `order`; explain
  that the same number has two byte orders, network formats here use big endian, and
  reading with the wrong order gives 513 for the bytes `01 02` (258 read correctly);
  writes outside 0 to 65535 throw `RangeError`. Quote `BE: 0102`, `LE: 0201`,
  `BE bytes read as LE: 513`, `PASS: u16 written and read in both orders`.
- ex-base64url (4.3.4): `original: fbfffe01`, `changed: fbff7e01`. Explain: one
  character holds six bits and does not align with bytes; `_` is 63 (`111111`) and `9` is 61
  (`111101`); the differing bit is the top bit of the third byte, so `fe` becomes `7e`; a
  changed character can touch two bytes, and a character outside the alphabet is skipped
  (the decoder does not throw, 4.3.4), which shifts all later bytes. Quote the starter's
  `explanation words: 0` failure and the solution's `PASS`.
- ex-flags (4.3.9): flags byte after the version (`0000000801050341` + `2d310000` for id
  `A-1`, flags 5, no lines); `writeUInt8` throws `RangeError` at 256; the reader needs
  `need(3)`; body size grows by 1. Quote starter `your tests: 3 pass, 0 fail` with
  `FAIL at least 5 tests pass`, solution `your tests: 5 pass, 0 fail`, `PASS: flags field
  added and tested`. Remind: apply the same edit to `order-frame.mts` and its byte test.
- ex-chunks (4.3.4): `StringDecoder` `write` then `end`; `TextDecoder.decode(chunk,
  { stream: true })` then a final `decode`. Quote starter `viaChunks: 14 of 20 offsets give
  the same text, wrong at 3,12,13,16,17,18` (the same for `viaTextDecoder`) and solution
  `20 of 20 offsets give the same text` for both. Explain: offsets 3, 12, 13, 16, 17 and 18
  fall inside a character (3 inside `ë`, 12 and 13 inside `€`, 16 to 18 inside `🙂`;
  byte positions counted from the text, not run separately); the naive decode turns each half into U+FFFD.
- ex-u64 (4.3.5): `writeBigUInt64BE`/`readBigUInt64BE`, type `bigint`, line size
  `4 + 8` after the sku, `need(skuBytes + 12)`; `Number` would round above 2 ** 53 (4.3.5:
  `2n ** 63n + 5n`); `2n ** 64n` throws `RangeError`. Quote starter three `FAIL` lines
  and solution `ok   2n ** 63n + 5n is 8 bytes on the wire`, `your tests: 5 pass, 0 fail`.
  Note the tests had to change from `4999` to `4999n`.
- ex-checksum (4.3.7): `byteSum` modulo 2 ** 32 appended as the last four body bytes;
  decoder compares before parsing and throws `FrameError("checksum mismatch")`. Quote
  starter `flipped bits rejected: 40 of 152` (only structural errors) and solution
  `flipped bits rejected: 184 of 184`. What it does and does not protect (quote both):
  `two characters swapped: accepted as A-21` (a sum ignores order and equal-sum edits) and
  `length prefix flipped: 0 orders, consumed 0 of 27` (the prefix is outside the sum, so
  a longer length stalls silently); it detects accidental corruption, not tampering, and
  hashes and MACs belong to Part 08.

## 2026-12-21: 4.3.13 intended answers (for the 4.3.14 writer)

Section file: `book/04-nodejs/4.3.13-interview-quiz.md`. New quiz file
`examples/4.3/quiz/quiz.mts`, saved output `quiz-output.txt` (and `-run1`, identical;
all verified by opening the saved files). Interview follow-ups are one clause each.

Interview (topic, then the follow-up's saved answer):
1. `Buffer` is a `Uint8Array` subclass (a view) over an `ArrayBuffer` (4.3.2). Follow-up:
   `isBuffer(Uint8Array): false`, `instanceof Uint8Array: true` (`views-output.txt`).
2. `Buffer#subarray` shares memory (`subarray: 2 3 true u8[2] = 200`); legacy
   `Buffer#slice` shares too; `Uint8Array#slice` copies (4.3.2). Follow-up:
   `Uint8Array#slice copies: u8[0] = 11 | plain[0] = 1` (`views-output.txt`).
3. `alloc` zero-fills; `allocUnsafe` may show stale bytes and is pooled when small
   (4.3.6). Follow-up: `allocUnsafe(32767)` pooled (`offset > 0: true`), 32768 not
   (`false`) (`pool-output.txt`). Optional context: 8,372 non-zero bytes against 0
   (`stale-output.txt`; a count, not guaranteed).
4. A multi-byte character split across chunks decodes per chunk as U+FFFD; fix: collect
   and concat first, `StringDecoder` or `TextDecoder` with `stream: true` (4.3.4).
   Follow-up: `naive length: 1750 U+FFFD: 1250` for 3,000 bytes in 4-byte pieces
   (`split-chars-output.txt`; correct length 1000).
5. Hex doubles the size (2 chars per byte), base64 is about 4/3 with `+` `/` and `=`
   padding, base64url swaps to `-` `_` and may drop padding (4.3.4). Follow-up:
   `ab YWI= YWI` (`base64-output.txt`).
6. Byte order of multi-byte numbers; network protocols conventionally use big endian
   (the lab's header is `u32` BE; 4.3.5, 4.3.7). Follow-up:
   `DataView at 4, no flag: 78563412` (big endian by default; with `true` it is little
   endian) (`endian-output.txt`).
7. Length prefix (u32 BE), buffer partial bytes, parse whole frames, cap the length
   (1,024 in the toy) (4.3.7). Follow-up: `true length 4294967295 > 1024`, then
   `after failure: length 4294967295 > 1024`: `FrameError`, remembered, later pushes
   throw it again (`frame-output.txt`).
8. `postMessage` clones by default (arrives as a `Uint8Array`, whole slab); transfer
   only the `ArrayBuffer`, never a pooled buffer; copy to an exact `ArrayBuffer` first
   (4.3.8). Follow-up: `transfer pooled -> DataCloneError | Cannot transfer object of
   unsupported type.` (`thread-buffers-output.txt`).
9. Not here: honest answer from 4.3.10. Follow-up: no, slower in all four saved rounds
   (encode+`runFrame` 1,037 to 1,186 ms against `run` 872 to 1,041 ms;
   `probe-lab-b-output.txt` and `-run1`); the cause (pricing dominates) is an inference,
   not run. The frame is smaller (138,890 against 453,891 B) and posts faster.
10. The decoder accepts either alphabet and ignores bad characters instead of failing,
    so it checks nothing; a forged cursor with the right structure still passes
    (4.3.4, 4.3.10). Follow-up: `!!!! as base64: 0 bytes` (`base64-output.txt`).
    Also `zz12 as hex: (empty)`, `with spaces: hello`.

Quiz (exact lines are in the saved files):
1. `u32: 300 738263040` (`quiz-output.txt`). Bytes `00 00 01 2c`: BE reads the first
   byte as most significant, 0x012c = 300; LE reads `2c 01 00 00` = 0x2c010000 =
   738263040 (4.3.5).
2. `u16: 65534 -2 65279`: bytes `ff fe`; unsigned BE 0xfffe = 65534; signed BE (two's
   complement) -2; LE reads `fe ff` = 0xfeff = 65279 (4.3.5).
3. `text: 3 6 6`, hex `6ec3a9e282ac`: `n` = `6e` (1 byte), `é` = `c3a9` (2), `€` =
   `e282ac` (3); `length` counts UTF-16 units, `byteLength` the UTF-8 bytes (4.3.3).
4. `pool.mts`: `alloc(10)` false; `allocUnsafe(10)` true with `buffer.byteLength:
   65600`; `allocUnsafeSlow(10)` false; `from([1, 2, 3])` true (4.3.6;
   `pool-output.txt`). The 65,600 (not 65,536) is as saved; cause not investigated.
5. `sender after: length 0 byteLength 0` (the `Buffer.alloc(16, 7)` transferred; the
   sender's view is detached) (4.3.8; `thread-buffers-output.txt`).
6. `case a`: the first line (`"total: ���5" length 11`, U+FFFD count 3) is the bug: a
   per-chunk `toString` split `€` across chunks; fixed `"total: €5" length 9` after
   concat or a decoder (4.3.11; `clinic/probe-clinic-output.txt`; 4.3.4).
7. `-__-AQ`; base64 is `+//+AQ==`: `+` `/` become `-` `_`, padding dropped (4.3.4;
   `base64-output.txt`).
8. `pushes that returned frames: 3 of 26`; the `café €` frame starts `00000009`
   (u32 BE length 9: 6 characters, 9 bytes) (4.3.7; `frame-output.txt`, wire hex
   `0000000568656c6c6f00000009636166c3a920e282ac00000000`).
9. `case c`: written little endian (`e8000000`), read big endian giving 3892314112 (the
   clinic's wording: bytes `e8000000` read as big endian 3892314112, as little endian
   232): the writer and reader must agree; fix by writing with `writeUInt32BE` (or read
   LE), preferably BE for a protocol (4.3.5, 4.3.11; `clinic/probe-clinic-output.txt`,
   also `endian-output.txt`: `232 as BE: 000000e8 | read as LE: 3892314112`). Note the
   quiz wording says "wrote 232 as e8000000, read 3892314112": the writer used LE and the
   reader BE.

## 2026-12-21 Chapter 4.3 review resolution (fix pass)

1. Author decisions (delegated): (a) a one-sentence note was added to the closed 4.2.10
   (listings there are the 4.2 versions; Section 4.3.10 extends the files); 4.2 is at
   7,000 prose words, exactly the cap, so the note is 11 words and 4.2 is otherwise
   unchanged. (b) The lab decoder `createFrameDecoder` was fixed (option a of review
   F-2): it collects pieces, joins once when `held >= need`, copies the remainder into
   its own `Uint8Array`, and fails for good after a bad frame. Measured in
   `examples/4.3/decoder-cost.mts` (two saved runs): 20,000 one-byte pushes 1.4 ms in
   both, 40,000 pushes 3.1 and 3.6 ms, 1,000,000 pushes 44.2 and 39.3 ms; joining on every
   push 78.4 and 77.3 ms (20,000) and 153.1 and 190.8 ms (40,000). (c) The clinic
   (4.3.11) remains the home of teaching step 7 for 4.3.3 to 4.3.8 (review F-19).
2. Test counts are unchanged: the new assertions (decoder pending bytes and failed state,
   `NaN` and fractions) went into existing tests 3 and 5, so the lab A suite stays six
   tests, `npm test` 323 after 4.3.9 and 329 after 4.3.10, `node --test server/test/` 23.
3. `writeOrder` refuses non-integer quantity and price (`RangeError`), because
   `writeUInt32BE` only checks the range (`1.5` wrote `00000001`, `NaN` wrote `00000000`,
   saved in `endian.mts`). Lab B's timings were re-saved (the codec changed): `run` 896 to
   1,118 ms, `runFrame` 833 to 951 ms, encode 153 to 210 ms, encode plus `runFrame` 986 to
   1,161 ms, still slower than `run` in all four rounds; 4.3.10 and the answer key use the
   new numbers. `probe-lab-a.sh` (baseline 317, total 323) is kept as the record made when
   only lab A existed; its baseline step cannot be reproduced on the finished tree, so
   `probe-lab-a-tests.sh` runs the six tests twice and the little-endian what-if.
4. `Buffer.from(small)` of a small buffer is pooled again (65,600); `allocUnsafeSlow` or
   `new Uint8Array(view)` give a block of their own (`pool.mts`, review F-1). The 64 extra
   bytes are `kPoolAlignment = 64` in Node.js 26.14.0's `lib/buffer.js` and the pooled
   `DataCloneError` follows from `markAsUntransferable(allocPool)` there (lines 188, 198,
   201); both read from the runtime with `process.binding('natives').buffer`
   (`probe-source.sh`, two saved runs), and the worker_threads page (v26) says the same
   twice. The Buffer page does warn that browsers alias `latin1` to `win-1252`: review F-7's
   claim that no warning exists is rejected (page text quoted in 4.3.3); the saved
   difference line was added anyway.
5. Glossary: 13 misplaced 4.3 rows moved into sorted positions; `byte order mark (BOM)`,
   `frame states` and `ICU` added: 22 rows carry 4.3 (the earlier count of 17 in decision 7
   of 4.3.10 was 19, then 22). Clinic case 2 now also has 4,000 and 8,000 chunks (257 to
   11,493 ms; quadratic copying predicts 25 times for five times the chunks, the runs gave 42
   and 43, unexplained).
6. Chapter 4.3 prose is 6,977 words (cap 7,000). Chapter 4.4 builds on `createFrameDecoder`
   as printed; the pool queue is unbounded (backpressure, 4.4) and `runFrame` takes the
   caller's bytes (no retry after a crash).

## Chapter 4.4 plan (2026-12-21)

Plan: `course/plans/chapter-4.4.md` (approved automatically). Decisions:

1. Section list: 15 sections (why; the four kinds and chunks; reading modes; writing and
   backpressure; a source that obeys `push()` and four ways to connect; `Transform` and
   `objectMode`; `pipeline`, errors and cleanup; cancellation and generators; `zlib`,
   files, HTTP and Web Streams; lab A streaming export; lab B frame and pricing stages;
   clinic; exercises; interview and quiz; summary and key). Mapping as 4.1 to 4.3.
   Budget 6,140 prose words (Part plan 6,400; headroom for review fixes after 6,977 to
   7,000 in the last chapters).
2. Deviations from the Part plan: the export streams CSV through the core's
   `exportOrdersCsv` per batch (test: equality with the in-memory CSV for 10,000 orders)
   instead of an NDJSON `Transform`; NDJSON is run in 4.4.6 and is exercise 4. Two extra
   lab pieces keep promises of 4.3: `frame-stream.mts` (a `Transform` over
   `createFrameDecoder`, failing on input that ends mid-frame) and `price-stream.mts` (a
   `Transform` that prices a batch on the pool and calls back only when it answers, so the
   pool queue stays at most 1 against 48 for a loop of 50 `runFrame` calls).
   `price-pool.mts` and every 4.1 to 4.3 file stay unchanged.
3. Test counts: baseline 329 (re-run in the repo: 329 pass); Lab A +4 = 333; Lab B +4 +3
   = 340 (prototype in a scratch copy: 340 of 340 three times, typecheck 0).
4. Observed on 26.14.0 and against the docs: byte `highWaterMark` 65,536 (docs: bumped
   in v22.0.0, 16,384 on Windows); `readable.read()` returns one chunk per call since
   v26.0.0; `Readable.from` sets `objectMode` and a mark of 1; `ServerResponse` is not
   `instanceof Writable`; `map`/`filter` are Stability 1 (named, not used in the lab);
   `compose`, `toWeb`, `fromWeb` stable since v24.0.0 and v22.17.0.
5. `highWaterMark`, `drain` and `flowing mode / paused mode` get rows of their own (the
   Part plan lists them inside the backpressure row or not at all); 13 glossary rows.
6. The pricing stage runs one batch at a time (honest: it bounds the queue, not the
   throughput); widening it is exercise 5; no speed claim.
7. `pipeline` is called in two explicit forms in the lab: the array-plus-options overload
   fails `tsc` for a union-typed array.

## Section 4.4.4 (2026-12-21)

1. The ignore/honour memory comparison runs in two processes (`ignore-false.mts` with
   and without the argument `honour`): in one process the second run started with
   312 MiB of `arrayBuffers` left from the first. The honouring peak is a sample (19.4
   and 19.5 MiB in the saved runs; the plan had 19.4 and 19.3).
2. Write after `end()` is shown on a fresh stream with `end()` then `write()`; after
   `'finish'` the same write printed no `'error'` in the first draft run (not saved, not
   quoted).

- 2026-12-21, Section 4.4.6: the two-buffer probe is `examples/4.4/two-buffers.mts`, not
  `life.mts` (4.4.7 owns that name). The line splitter's cap counts characters
  (`MAX_LINE_CHARS` 1,024); 4.3.7's cap is `MAX_BODY_BYTES` 1,024, not 1 MiB as the
  chapter plan said. Added glossary row `flush(callback)` (plan: no new row).

- 2026-12-21, Section 4.4.7: one example file `examples/4.4/life.mts` with six modes (plan
  named `pipe.mts` / `pipe-vs-pipeline.mts`). The success-path `close` order is observed
  only. The async-function last stage result (plan fact 10) is not run here; 4.4.8 may
  teach it. Glossary rows added: `finished`, `pipeline`, premature close, stream error
  handling.

- 2026-12-21, Section 4.4.8: one example file `examples/4.4/abort-generators.mts` with five modes (abort, pre, stage, last, map). Plan fact 10's last-stage result is now taught as observed. The `pipeline([a, b], options)` tsc failure is stated in the text as a plan check, not re-run (no saved run); `addAbortSignal`, `compose` and `Duplex.from` are named as not run. Glossary row added: async generator stage.

- 2026-12-21, Section 4.4.9: examples are `examples/4.4/gzip.mts` and `sources.mts` (plan: `misc.mts`/`life.mts`); the HTTP server uses port 0, so no port from 3631-3634 was needed. Not taught: missing-file `ENOENT`, the 200,000-byte POST read, `Writable.toWeb`/`Duplex.toWeb` runs (named, not run).

- 2026-12-21, Section 4.4.10: Lab A as planned (CSV through the core per batch, two explicit `pipeline` calls, 4 tests). The demo's order has one line and plain ids, so the byte count is 5,088,931 (plan prototype: 6,288,936); heap peaks 124 to 132 MiB (memory) and 28 to 29 MiB (stream) replace the prototype's 133/129 and 29. Probe: `examples/4.4/probe-lab-a.sh`. `batchSize < 1` throws `RangeError`, untested.
- 2026-12-21, Section 4.4.11: Lab B as planned (4 + 3 tests, counts 337 and 340). The pricing stage throws on a missing total instead of `?? NaN`. The sink saw `queued` 0 (plan: <= 1; the test keeps <= 1); the loop gave 48 as planned. Probe: `examples/4.4/probe-lab-b.sh`. `batchSize < 1` throws `RangeError`, untested.
- 2026-12-21, Section 4.4.13: six exercises with checks as planned (plan: files under `examples/4.4/exercises/`). Solutions already written in `examples/4.4/solutions/` to prove each check passes; the answer key (4.4.15) reuses them. Exercise 4 uses `writableObjectMode: true` so only the input side is objects. Exercise 6 watches a separate `client` stream with `finished` (an export whose sink is destroyed stops by itself, so the sink alone would not show what `AbortSignal` adds).

- 2026-12-21, Chapter 4.4 fix pass (reviews/chapter-4.4.md, Resolution): correction to
  the 4.4 plan fact 4 and the 4.4 decision 4 above: `stream.compose` is marked stable in
  v26.2.0 (nodejs.org v26 `stream` page history, re-read); v24.0.0 and v22.17.0 are the
  stable rows of `Readable.toWeb`, `Readable.fromWeb` and `Writable.toWeb`. Corrected in
  4.4.8, `course/versions.md`; cite v26.2.0 if a later chapter uses `compose`.
- 2026-12-21, Chapter 4.4: plan fact 4 said the three obeying connections stay at most 1
  chunk ahead; the saved runs say 2 (4.4.5 prints 2, with `produced - consumed` defined).
- 2026-12-21, Chapter 4.4 fix pass: the line splitter of 4.4.6 tests the cap after the
  split (the kept tail and each finished line), so a large chunk of short lines is fine;
  mode `many` is saved. Chapter 4.5 may feed it 64 KiB file chunks.
- 2026-12-21, Chapter 4.4 fix pass: lab tests grew to 6 (A), 5 (frame stages) and 6
  (pricing stage): counts 329, 335, 340, 346; `node --test server/test/` 29, 34, 40. This
  replaces the 333, 337, 340 and 27, 31, 34 of the section entries above. `batchSize < 1`
  is now tested in both labs (lab A a rejection on the first pull, lab B a throw at
  construction). Lab A tests carry a 30-second timeout. Demo peaks re-saved (memory 112
  to 128 MiB, stream 29 MiB).
- 2026-12-21, Chapter 4.4 fix pass: the `pipeline` array-plus-options typing failure is
  now a saved run (`examples/4.4/probe-pipeline-typing.sh`, `broken/pipeline-array.mts`);
  4.4.8 states it as run. `final(callback)` has a glossary row (4.4.4).

## Chapter 4.5 plan (2026-12-21)

Plan: `course/plans/chapter-4.5.md` (approved automatically). Decisions:

1. Section list: 16 sections (why; the three forms and the pool; descriptors, `FileHandle`
   and leaks; files as streams; writing without damage: atomic replacement and `fsync`;
   errors, codes and modes; paths, URLs and one guard; watching and listing; standard
   streams and the TTY; arguments, environment and exit codes with `node:os`; lab A;
   lab B; clinic; exercises; interview and quiz; summary and key). Nine core sections;
   `fs.watch` and `fs.glob` share 4.5.8; signals are one run in 4.5.10. Budget 6,180 prose
   words (Part plan 6,400; headroom for review fixes after 4.4 grew by 1,021).
2. Deviations from the Part plan: the "atomic snapshot" is the compacted log (one file:
   appends plus `compact()` through `writeFileAtomic`); the store holds `SupplierOrder`
   rows keyed by `ref`; extra lab files `atomic-write.mts`, `ndjson.mts` (the 4.4 review
   F-1 consequence: a splitter that survives 64 KiB chunks) and `import-run.mts` (the
   command with injected arguments, environment and streams); `bin/import-orders.mts`
   stays thin and sets `process.exitCode` (no `process.exit()`).
3. Test counts: baseline 346 (re-run in the scratch copy); Lab A +9 = 355; Lab B +12 =
   367 (prototype: 367 of 367 three times, typecheck 0, `node --test server/test/` 61).
4. Tests spawn the real files with `process.execPath` (Node 26.14.0 runs `.mts`
   directly): no `--import` is needed. A crash is tested with a seam that throws and with a
   child killed by `SIGKILL` in the same seam. No test asserts `EACCES` (the suite may run
   as root); `fsync` cannot be tested (the mutant without it passes) and the book says so.
5. Observed on 26.14.0 and not in the docs pages read (each says "observed"): an unclosed
   `FileHandle` collected by the garbage collector is an uncaught `ERR_INVALID_STATE` (the
   docs summary says a process warning: the writer re-fetches and quotes both);
   `process.exit()` truncates a pipe's pending output; `exitCode` 256 exits 0; `isTTY`
   `undefined` off a terminal; `fileURLToPath` and `pathToFileURL` error codes; the
   `readline` and `readLines()` `break` descriptor leak.
6. Term amendments: `append`, `TTY`, `file mode / umask` get rows of their own; `error
   code` covers the set the section runs; `fileURLToPath / pathToFileURL` is one row; 22
   glossary rows.
7. The Part plan's "to verify" items: `fs.watch` and `fs.glob` are run (glob is stable per
   the docs history); `--permission` is named in one sentence, its page not fetched, not
   run. Path traversal: one lexical guard (with `..a`, a sibling prefix and a symlink
   bypass shown); the Part plan's "Chapter 8.x" is Chapter 8.2 or Part 08, to be checked
   by the 4.5.7 writer.
8. Ports 3641 to 3644 reserved and unused; permission probes run as uid 65534 through
   `setpriv` from a copy under `/tmp` because the sandbox runs as root.

## 2026-12-21 — Section 4.5.1

- The section heading follows the plan entry ("Why this matters, objectives,
  prerequisites"); the outline and 4.1 to 4.4 say "objectives and prerequisites". Both
  pass check-book; the plan's wording was used as instructed.
- The box states the dropped-`FileHandle` error as run (re-run with an inline snippet in
  `probe-versions.sh`, exit 1, fd 20) and the docs' "process warning" as differing; no
  side is picked. Section 4.5.3 repeats it with `handles.mts`.
- Prerequisites list only sections the chapter uses; 4.1.4 and 4.2.3 are the plan's
  `readFile`-in-the-pool and pool references.

- 2026-12-21 (4.5.3): The `break` leak probe needs a multi-chunk file: on a 3-line file the
  `readline` input had already ended, so `input.destroyed` was `true` and the delta 0
  (a confound). `examples/4.5/leak-loops.mts` writes about 550 KB; the plan's result
  (readline `break` leaves the input and one descriptor open until `input.destroy()`)
  reproduced. The gc example's 251-character error line is folded with `fold -s -w 88`
  in the printed command; the fd in it was 21 (plan 20) because of the pipe (an inference).
- 2026-12-21, 4.5.4: `examples/4.5/readfile.mts` builds its own NDJSON rows, so the plan's 121,562 bytes and two chunks became 164,226 bytes and three; a `split` mode (multibyte character at byte 65,535) was added as the section's testing example. The `createReadStream`-on-missing-file crash deferred by 4.5.3 is `missing-file.mts`; its stack frames are trimmed by `examples/4.5/trim.sed`. The 3 GiB `readFile` refusal and the dead `signal` are in `readfile-limits.mts` (run once more by `probe-files-as-streams.sh`).

- 2026-12-21, 4.5.5: Helper example is `examples/4.5/write-atomic.mts` (not `atomic-write.mts`, the lab's name in acme-orders). The `fsync` cost ratio of about two (plan) did not reproduce: saved runs show 22 to 37 ms without and 132 to 180 ms with `sync()`; the book prints times, no ratio. The reader's bad-read counts differ from the plan (samples). `lost update` has a glossary row (4.2.7), so no new row. `fsPromises.mkstemp` (experimental, v26.14.0) is named in a version box only.
- 2026-12-21, 4.5.6: Examples are `errors.mts` and `permissions.mts` (plan said one `errors.mts`); permissions run as root and as uid 65534 through `setpriv` by `probe-errors-modes.sh`, both outputs saved. Glossary: `error code` (1.7.2) kept; the new row is `error code (ENOENT, EEXIST, EACCES)`.
- 2026-12-21, 4.5.7: Examples are `paths.mts` and `guard.mts` (plan: one `paths.mts`); the guard table prints three columns (`guard`, `prefix`, `dots`) and the symlink case runs in a temp folder removed in `finally`. Path traversal is owned by Chapter 8.2 "Injection & Input Handling" in course/outline.md; the section says "Chapter 8.2". `isInside` refuses `""` (the base itself) as the plan's rule says.

- 2026-12-21, 4.5.8: Examples are `watch.mts` (mode `file` or `folder`, one run each, same script) and `listing.mts`; probe `probe-watch-glob.sh`. The plan's folder sequence for an atomic replace ended with `change:orders.ndjson`; the run showed four events without it, so the book prints the run. The plan's "one write gives one or two `change` events" case (200,000-byte write) and the new-file sequence were not re-run and are not taught.
- 2026-12-21, 4.5.9: Examples are `stdio.mts`, `bigout.mts`, `epipe.mts`, `stdin.mts` (plan: `epipe3.mts`); probe `probe-standard-streams.sh` runs each twice. `epipe.mts` has a `paced` argument because the plan's `console.log` exit 0 held only in a tight loop (160 writes); paced 20 ms apart, `console.log` crashed with exit 1. The book prints both. The terminal cases use `script` (a pty, `isTTY` true); stdin wait uses `sleep 4 | script -qec "timeout 2 node ..."` so the inner node is bounded; `columns` and the I/O platform table were not run.

- 2026-12-21, 4.5.10: Examples are `argv.mts`, `env.mts`, `exits.mts` (ten modes) and `os.mts` (plan: `misc.mts`, with glob and `mkdtempDisposable`, which 4.5.8 and 4.5.3 already taught); probe `probe-argv-env-exit.sh` runs each twice. The SIGTERM line is in `os.mts` and sets no exit code (4.11 owns it). The docs table says exit code 2 is unused by Node (reserved by Bash) and 9 is Node's own invalid argument; the book's 0/1/2 convention is stated as the book's. No `process.env` glossary row of its own: it shares the `process.argv` row (plan: decide and log). `parseArgs` `--` behaviour is from the run; the docs excerpt read does not describe it.

- 2026-12-21, 4.5.11: Lab A files written afresh from the plan (the prototype is not in the repo); the section file is `4.5.11-lab-atomic-ndjson.md` as the plan table says. `splitLines` also checks the cap in `flush`. The server tests and the fixture import `../src/...` and `../../src/...` like the existing server tests (`#lib/*` points at `acme-orders/src/lib`, not `server/src`). The test list names differ from the plan prose; counts match (5 + 4 = 9; 355 and 49). Mutants by hand: skip rename fails 2, skip temp cleanup fails 1, `toString()` per chunk fails 2, no CR drop fails 1, temporary in `/dev/shm` fails 4 (EXDEV), no `sync()` fails 0, `"wx"` to `"w"` fails 0 (only a name collision shows it; the counter prevents one). Probe `probe-lab-a.sh`.

- 2026-12-21, 4.5.12: Lab B files written afresh from the plan (the prototype is not in the repo); the section file is `4.5.12-lab-store-import.md`. Tests and the command import `../src/...`; `#lib/*` is not used. The source stream is made as an argument of `pipeline` after the store opened; the function-source form `() => createReadStream(file)` hung (Node exit 13) when a later stage threw, saved as `examples/4.5/pipeline-source.mts`; the cause was not investigated and the book says so by quoting the run only. Open-time recovery: an unterminated last line is torn only if it does not parse (`repairedTail`); an unterminated valid line is kept and the file rewritten with its newline. The concurrency test includes a `compact` in the middle (an earlier draft without it passed with the chain removed: not saved). `process.exit()` mutant fails no test (output too small), stated in the book. No `::: version` beyond one box on `.mts` direct execution. The import prints `imported N orders, store holds M`; errors print the message then `stopped after N orders`.

- 2026-12-21, 4.5.16: The answer key is 1,105 prose words against the plan's 380 (ceiling 410): the 4.4 review found a short key failed the brief (F-2), so the six solutions are printed in full and interview notes are paragraphs; the chapter lands at 6,584 prose words, 416 under the cap. `check-lock.mjs` prints the lock message on its own `said:` line so the saved output has no line over 90 characters.

- 2026-12-21, 4.5 review fixes: The answer to exercise 4 uses the nearest existing parent's `realpath` plus `lstat` for a dangling link (the simple `ENOENT`-means-new-file version let a write through a symlink out of the base). `writeFileAtomic` is kept as is: its caveats (default mode, symlink replaced, stale temporary) are in 4.5.11 Pitfalls with a saved run (`atomic-mode.mts`). The valid-unterminated-line store test is added (counts 368 and 62); the other surviving mutants are listed in 4.5.11 and 4.5.12, not tested. A fresh process holds 20 descriptors; the `/proc/self/fd` listing shows 21 because it counts its own directory handle (4.5.3, `fd-baseline.mts`); later chapters that print such counts use 20 or a difference. `splitLines` does not count a `\r` that ends a chunk against the cap (test added inside the existing cap test). The function-source `pipeline` hang is described only as the saved case (a later stage threw with a `Transform` between); 4.6 should not recommend that form. `lab-a-suite-output.txt` keeps the 355 and 49 counts of the end of Lab A (a re-run after Lab B shows 368 and 62). Chapter prose 6,916 words.

## Chapter 4.6 plan (2026-12-21)

Plan: `course/plans/chapter-4.6.md` (approved automatically). Decisions:

1. Section list: 16 sections (why; `EventEmitter` basics; the `'error'` event and
   `captureRejections`; listener leaks; awaiting events with `once`, `on` and `'drain'`; the
   `EventTarget` bridge; `AsyncLocalStorage` basics; `run` against `enterWith` and lost
   context; `AsyncResource`, queues and `async_hooks`; cost and the request-id log line; lab
   A; lab B; clinic; exercises; interview and quiz; summary and key). Nine core sections;
   `diagnostics_channel` is one paragraph in 4.6.9. Budget 5,920 prose words (Part plan
   6,400); the answer key is planned at 850 because the 4.4 and 4.5 review fixes grew
   chapters (4.4 by 1,021 words in its review, 5,507 to 6,528; 4.5's plan of 6,180 ended at
   6,916).
2. Deviations from the Part plan: the typed emitter is a **subclass of Node's
   `EventEmitter`** (`EventEmitter<ServerEventMap>`), not a wrapper over the core
   `EventBus` (a different contract); the event is `order.stored`, not `order.created` (a
   last-line-wins store cannot tell new from replaced); `withEvents` is a decorator over
   `OrderStore`, so no 4.5 file is edited; the Part plan's "context survives EventEmitter
   callbacks" is refined: a listener sees the **emit caller's** context (observed), so the
   lab tests the case that works and the case that does not; no HTTP (4.7 wires the
   context into `http.createServer`); the worker proof is a fixture.
3. Test counts: baseline 368 (re-run in the scratch copy, 18.2 s); Lab A +6 = 374; Lab B
   +6 = 380 (prototype: 380 of 380 twice, typecheck 0, `node --test server/test/` 74).
4. Lab design: `withContext` stores a frozen copy and uses `run` only; `enterWith` is
   taught as the thing to avoid (Stability 1); `ServerEvents` sets `captureRejections` per
   instance, adds no default `'error'` listener and returns `Disposable` subscriptions;
   tests never assert a duration and every `once` that watches an emit is created before
   it.
5. Observed on 26.14.0 and not in the docs pages read (each says "observed"):
   `AsyncLocalStorage` is the `AsyncContextFrame` implementation by default (the docs
   name only the `--no-async-context-frame` flag); `executionAsyncId()` is 0 at an ES module's
   top level; the `enterWith` leak into a caller and a later timer; the `events.on`
   default buffer is unbounded; per-call times (samples). A hook that throws skipping
   `uncaughtException` listeners is in the docs and was run.
6. Term amendments: `EventEmitter` is one row; `events.once` and `events.on` one row each;
   `enterWith` explained in the `AsyncLocalStorage` row; `diagnostics_channel` gets a row
   (the Part plan says "named"); 11 glossary rows.
7. The docs for this chapter are fetched as the full `.json` pages with `curl` (not
   summarised); static methods are under `classMethods`: a converter that ignores them
   misses `AsyncLocalStorage.bind` and `snapshot`.
8. Ports 3651 to 3654 reserved and unused; memory and per-call probes run with `env -u
   NODE_OPTIONS`.

## Section 4.6.5 (2026-12-21)

- The plan's `on-buffer.mts` became `onhwm.mts` (modes `default` and `hwm`); `awaited.mts` has no `target` mode yet (4.6.6 adds it). The `hwm` run showed 1 `pause()` and 0 `resume()`; the book reports both and says `resume()` timing is not run. Added mode `late` (the 4.2.12 rule, ended by an abort).

## Section 4.6.6 (2026-12-21)

- The plan's `awaited.mts target` became a new `target.mts` (modes `once`, `throw`, `reject`, `error`, `shapes`); `misc.mts` is not used. `AbortSignal.any`, `timeout` and abort reasons are Section 1.7.5's and are named as not run. The already-aborted `addAbortListener` case was run (listener ran) because the v26 docs record a v26.11.0 change.

## Section 4.6.9 (2026-12-21)

- Plan facts that differed from runs: top-level `executionAsyncId()` in an ES module was nonzero, and a promise callback printed `eid 0 tid 0` in ESM and CommonJS alike (docs example: `eid 1 tid 0`); the book reports both and prints no varying ids. `console.log` inside `init` was run (stack overflow, exit 1), so it is no longer docs-only. `examples/4.6/docs-promise.cjs` is the one CommonJS file (not type-checked; `examples/tsconfig.json` includes `.mts` only for 4.6).

## Section 4.6.10 (2026-12-21)

- Plan per-call samples (no context 342, `run` 710, hook 1,105, flag `run` 2,302) were not reproduced on this run: the three-run ranges are in progress.md; the book quotes ranges as samples from one machine and makes no claim about a request. The hook is about 3x the no-context loop here (not the plan's about 4x); the book gives no ratio. `impl.mts` became the `impl` mode of `cost.mts`. The `request-log.mts` ids come from `randomUUID`, so its saved outputs differ per run by a 4-hex suffix and the probe diffs them after normalising it.

## Section 4.6.11 (2026-12-21)

- The lab module lives at `acme-orders/server/src/context/request-context.mts` (the chapter plan's path). Test 5 holds both the callback queue (unbound against `bindContext`) and an emitter listener (sees the emitter's context), keeping the plan's six tests. The worker test cannot be failed by any module mutant: the book says so. Mutant runs saved in `examples/4.6/lab-a-mutants-output.txt`.

## Section 4.6.12 (2026-12-21)

- The lab module is `acme-orders/server/src/events/server-events.mts` (the plan's path). A throwing listener does not fail `put`: the write is done before the emit, so `publish` catches the throw and emits `'error'` when a listener exists, else calls `process.emitWarning`. The plan's pitfall ("fails the put's caller") describes a bare `emit`.
- `subscribe` is cast-free: it keeps the typed generic signature and reaches `on`/`off` through `const untyped: EventEmitter = this`. Run: `emit` and `on` accept an unknown event name (`order.created` compiled); only `subscribe` rejects it.
- Plan tests 2 and 3 were re-split to fit six: test 2 is the throwing listener, test 3 holds the `'error'`-with-no-listener throw and the async rejection.

## Section 4.6.14 (2026-12-21)

- Exercises live in `examples/4.6/exercises/ex-*/` (starter plus `check-*.mjs`), solutions in `examples/4.6/solutions/ex-*/`, run by `exercises/run-all.sh`. Exercise 3 uses its own `AsyncLocalStorage` (the lab's context storage is private and frozen); 1 and 4 to 6 use or mirror the lab modules. Exercise 5's solution passes `signal` to `Readable.from` as well as to `on`: with `on` alone the abort surfaced only at the next read (run).

## Chapter 4.6 review fixes (2026-12-21)

Review: `reviews/chapter-4.6.md` (21 findings). Decisions taken with the author's
delegation, each following the review's recommendation:

1. F-2: text first, no code change. Lab B (4.6.12) teaches the three failures `publish`
   does not contain (a throwing listener stops the later ones; a throwing `'error'`
   listener makes `put` reject although the order is stored; an `async` rejection with no
   `'error'` listener ends the process after the put resolves), runs them in the new
   `examples/4.6/lab-b-limits.mts` (saved twice) and keeps item 4 of "Chapter 4.6 plan"
   (`ServerEvents` adds no default `'error'` listener). A default listener that calls
   `process.emitWarning` is a possible later change; it would close the third failure.
2. F-3: a seventh lab B test ("a failed put emits nothing; compact still works": a put
   on a closed store rejects and emits nothing; `compact` and `logSize` are exercised).
   Test counts are now 381 (`npm test`) and 75 (`node --test server/test/`); Lab B adds
   7 tests, so Lab A's saved baseline of 374 and 68 stays as printed. The mutant scripts
   grew: lab A 8 mutants, lab B 13 (the publish-in-`finally` mutant now fails 1 test).
   Surviving mutants are listed in 4.6.11 and 4.6.12: error message or `name` changed,
   the listener half of lab A test 5, `repairedTail`, async disposal, a non-`Error`
   throw not wrapped.
3. F-4: `examples/4.6/leak.mts` and `leakmem.mts` carry the `// file:` title line like
   every other file; the `--trace-warnings` line is now `leak.mts:30:12`.
4. F-17: three one-line forward pointers (4.10 in 4.6.4, 4.9 and 4.11 in 4.6.8); the
   React and NestJS comparisons are left out. Correction to item 5 of "Chapter 4.6
   plan": `executionAsyncId()` at an ES module's top level was **not** 0 on 26.14.0; it
   was nonzero (`top level has an id: true`, Section 4.6.9 entry above).
5. F-16: the exercise `FAIL:` lines stay as hints; `check-logger.mjs` gained a token
   inside an array (the solution already recursed into arrays).
6. F-10 rejected: the v26 `async_context.json` `enterWith` entry says "That is why
   `run()` should be preferred over `enterWith()` unless there are strong reasons to use
   the latter method" (re-fetched 2026-12-21); 4.6.8 now quotes it. F-9: the docs list
   "No longer experimental" (v17.4.0, v16.14.0) on `events.captureRejections` and
   `Symbol.for('nodejs.rejection')`, not on the constructor option (added v13.4.0).
7. F-5 and F-12: the typing check prints the commands as run; "the emitter's context" is
   "the context of the code that calls `emit`" (see the 4.6.11 entry above, which keeps
   its old wording as history).
8. `probe-leakmem-load.sh` (new, one saved run): 6 of 30 `off` runs printed 17 to 77 MiB
   under eight busy loops, so 4.6.4 says the 1 MiB is a sample.

## Chapter 4.7 plan (2026-12-21)

Plan: `course/plans/chapter-4.7.md` (approved automatically). Decisions:

1. Section list: 16 sections (why; sockets and `node:net`; `http.createServer`; request body
   caps and `413`; response backpressure and the client that leaves; server timeouts;
   keep-alive, `http.Agent` and closing; `fetch`; names, certificates and connection errors;
   the request context across a real server; lab A (the HTTP server); lab B (the API client);
   clinic; exercises; interview and quiz; summary and key). Nine core sections. Budget 5,900
   prose words (Part plan 6,400); the answer key is planned at 850 because the 4.4 to 4.6
   review fixes grew each chapter by 500 to 900 words (4.6: 5,833 first draft, 6,471 final).
2. Deviations from the Part plan: no `GET /orders` list route (the 4.5 store has `get` by
   ref and no iteration; editing it would break the printed 4.5.12 blocks), so the lab has
   `GET /orders/:ref` and the export streams the raw NDJSON log (superseded lines
   included) with `createReadStream`; `retry` is imported as `#lib/retry.mts` because the
   core's `index.mts` exports none (the package `imports` map resolves under `tsc -p
   server`, `tsx` and `node --test`); TLS gets one run and one glossary row although the
   Part plan says "named only"; `/health` stays a placeholder (4.11 owns it); proxies, HTTP/2,
   WebSocket and `EventSource` are named in one sentence each.
3. Test counts: baseline 381 (re-run in the scratch copy, 15.6 s); Lab A +12 (body 4, server
   8) = 393; Lab B +7 (client) = 400 (prototype: 400 of 400 twice, typecheck 0, `node
   --test server/test/` 94); the lab edits `package.json` (a `dev:server` script) and
   `.gitignore` only.
4. Lab design: `readBody` checks the declared length and the counted bytes, the `413` carries
   `Connection: close`; the request id from a header is accepted only if it matches `^[\w.-]{1,64}$`
   and is used for logs, never for access; `createOrderServer` passes `headersTimeout`,
   `requestTimeout`, `keepAliveTimeout` and `connectionsCheckingInterval` explicitly (the
   interval is a test knob: the default 30,000 ms made the prototype's slow-head test wait
   30 s); the client puts one `AbortSignal.timeout` on each try, joins the caller's signal with
   `AbortSignal.any`, reads every reply, never retries a caller's abort or a 4xx, and retries a
   `POST` only because the store is last-write-wins by ref.
5. Observed on 26.14.0 and not in the docs pages read (each says "observed"): the `fetch`
   connection counts (2, or 1 with a 5 ms pause, for five sequential requests); the
   cross-origin redirect dropping `Authorization`; `fetch` firing no `http.client.*`
   channel; the request's `'end'` listener running outside the request's context; `enterWith` in
   a handler leaking to the next keep-alive request only under `--no-async-context-frame`;
   the slow-body request reaching the handler before the `408`; the `clientError` hang; the
   partial file of a capped upload; the `lookup` position behind a busy pool. **Docs
   against run, both printed, no side picked**: the `keepAliveTimeout` default (65000 in the
   `createServer` option text, 5000 in the property text; the run printed 5000) and "without
   forwarding the request to the request listener" (true for slow headers, not for a slow
   body).
6. Term amendments: the Part plan's first row is split (`socket; node:net` and `listen; port 0;
   EADDRINUSE` in 4.7.2, `node:http server` in 4.7.3), the timeouts row is split (`server
   timeouts` in 4.7.6, `keep-alive; http.Agent` in 4.7.7); added rows `request body cap
   (413)`, `TLS; certificate; certificate authority (CA)` and `connection error codes`; `fetch`,
   `Request`, `Response`, `Headers` and the timeout rule are one row; 10 glossary rows.
7. The docs for this chapter are fetched as the full `.json` pages; the converter must walk
   `options` lists (the `createServer` defaults sit there). Blocked by the egress proxy:
   `fetch.spec.whatwg.org`, `undici.nodejs.org`, `www.rfc-editor.org` (MDN is reachable).
8. Ports 3661 to 3664 reserved; only 3661 is opened (the lab A demo, `serve.mts`); every
   other server uses port 0. Memory probes run with `env -u NODE_OPTIONS`. Servers a script
   starts in the background are started without `setsid` and killed by pid (a `setsid`
   wrapper made `$!` the wrapper's pid and left the real process running).
9. 2026-12-21 (4.7.1): `process.versions.openssl` is 3.5.9 and the `openssl` command is
   3.0.13; the TLS section (4.7.9) says which one made the certificate and which one the
   runtime uses. The 4.7.1 version box keeps to the 187-word ceiling: the `req.signal`,
   `fetch` and `keepAliveTimeout` facts stay in it; `keepAliveTimeoutBuffer` (4.7.6), the
   proxy variables (4.7.8) and the HTTP channels (4.7.10) are flagged where taught.
10. 2026-12-21 (4.7.2): `events.once(server, "error")` resolves with an array (it does not
    reject) because the awaited event is `"error"` itself; later sections that wait for a
    failure through `once` must destructure `[err]` or wait for another event. Observed on
    26.14.0; the docs `once` sentence does not cover this case.
11. 2026-12-21 (4.7.6): `connectionsCheckingInterval` is a runtime option and property of
    `http.Server` (printed 30000) that `@types/node` does not declare; `createServer`
    accepts it in the options, reading it needs a cast. The 30 s pitfall is saved as a run
    that asserts `408 came after more than 10 s`, not a duration. The docs' two
    `keepAliveTimeout` defaults and the 408 sentence are printed against the runs.
12. 2026-12-21 (4.7.7): the plan's idle-only `closeIdleConnections()` step is not a separate result on 26.14.0: `server.close()` had already closed the idle connection (open 2 to 1), so `closeIdleConnections()` changed nothing; the section prints that run beside the docs' v19.0.0 note. `agent.requests`, `sockets` and `freeSockets` are summed over their arrays; `http.globalAgent.destroy()` runs before the pool count so its idle socket is not counted.
13. 2026-12-21 (4.7.9): the TLS example generates its self-signed certificate with the `openssl` CLI (3.0.13) into a temp dir inside `tls.mts` and removes it in `finally`, so no key or certificate is committed and no PEM text is saved; Node's bundled OpenSSL is 3.5.9 (`process.versions.openssl`), so the section names which one made the certificate. Three `dns.lookup` trials ran in one process (pool already warm after trial 1) and printed the same position each time; the plan's 3, 2, 2 did not recur, so the book quotes only the saved lines.
14. 2026-12-21 (4.7.10): the examples use `examples/4.7/request-context.mts`, a cut copy of the lab's `withContext`, `getContext` and `bindContext`, because the plan forbids importing `acme-orders` from examples. `dc1.mts` (message keys, `*.created` channels) was reduced to `channels.mts` (four channel names, `http.get` against `fetch`) for the word target. Under `--no-async-context-frame` `run` gave `E1 none none`, the same as by default.
15. 2026-12-21 (4.7.11): Lab A follows plan deviation 2: `createOrderServer` takes `exportLines: () => Readable` and `serve.mts` passes `createReadStream` of the store's log, so the export route streams the raw NDJSON log (superseded lines included) instead of reusing the 4.4 CSV exporter, which takes core `Order` objects, not `SupplierOrder` rows. The slow-head test passes `checkIntervalMs: 20`; the mutant run (nine mutants, plan said five) is saved in `examples/4.7/probe-lab-a-mutants.sh`.
16. 2026-12-21 (4.7.12): Lab B's `createApiClient` reads every reply body before it branches on the status, a 404 included (the plan's prototype returned `undefined` on a 404 first and left that body unread: the 4.7.7 finding). It exposes no `onRetry`, so the demo shows retries through the stub's call log. The demo lives at `examples/4.7/lab-b-demo.mts` and imports the lab files by relative path (it type-checks under `examples/tsconfig.json`; plan fact 10's "examples never import acme-orders" is kept for every other 4.7 example). Mutants: nine, two survivors disclosed (body read only for a 2xx; ref not encoded).
17. 2026-12-21 (4.7.14): exercise 6 (`drainingServer`) needs more than the plan's order `close()`, `closeIdleConnections()`, deadline, `closeAllConnections()`: on 26.14.0 a keep-alive connection whose response ends after `close()` stays open until it times out, so a single `closeIdleConnections()` call forced a drain that should have finished (run in the solution check). The solution sweeps every 50 ms and the starter comment says so; Chapter 4.11 owns the complete shutdown. Exercise 3's `NetworkError` codes are `REFUSED`, `RESET`, `TIMEOUT`, `HTTP`, `OTHER` (the plan named the flags only). Exercise checks run real servers on port 0 and no `acme-orders` import.
18. 2026-12-21 (4.7.16): the answer key is generated, not typed: `examples/4.7/build-key.mjs` copies each solution file, quiz output, per-exercise slice of `solutions-output.txt` and `$ grep -E` evidence block from saved files into the section, so printed code and output equal the files (the 4.5 and 4.6 reviews' finding). Prose is 1,533 words against the plan's 850 (ceiling raised to about 1,500 by the author so the key is not thin). Exercise 6's finding is saved as `drain-finding.mts` (two identical runs): the connection busy at `close()` was still open 300 ms after its response ended and closed at the second `closeIdleConnections()`; the cause is not run. Quiz 3's body-not-read is answered from the code because the program prints nothing about it.

## Chapter 4.7 review fixes (2026-12-21)

Review: `reviews/chapter-4.7.md` (19 findings). Decisions taken with the author's
delegation, each following the review's recommendation:

1. F-1: tests close their server and sockets in `t.after()` (`withServer(t, ...)`,
   `serving(t, ...)`), so a test cancelled by its 30 s limit still ends the run. Proved
   with the hang-type mutants (`.pipe`, no interval, export renamed: the whole mutant
   run ends); the wrong comment is fixed in all three test files and 4.7.11 and 4.7.12.
2. F-2: 4.7.11 prints the whole of `body.test.mts` and `http-server.test.mts`.
3. F-4: the surviving mutants are listed (Lab A: 8 of 20; Lab B: 8 of 16) and three tests
   were added: `POST /health` is 405, a declared length exactly at the limit is accepted,
   and a malformed target is 400. Counts are now `npm test` 403 and `node --test
   server/test/` 97; Lab A alone is 396 and 90 (the checkpoint script sets Lab B's test
   file aside, so the count is the Lab-A-time one).
4. F-14: `new URL` failing in `http-server.mts` throws `HttpError(400, "BAD_URL")`.
5. F-9: the clinic has a fourth case (`headersTimeout: 100` with the default interval),
   with the broken code of cases 2 and 3; `grep` blocks are generated from saved files.
6. F-18: the retry codes of 4.7.9 are a five-row table.
7. F-11: generated sections (4.7.6, 4.7.11 to 4.7.16) start with a hidden
   `[//]: # (Generated by ...; edit it.)` line, not an HTML comment (the site renders raw
   HTML as text, and its test fails). Their templates are `examples/4.7/key-template.md`,
   `examples/4.7/templates/*.md` and `examples/4.7/quiz/section-template.md`; edit the
   template and re-run `node examples/4.7/build-key.mjs` (`--check` compares) and
   `node examples/4.7/quiz/build-section.mjs`. No check-book rule.
8. F-5: the check interval governs `headersTimeout` and `requestTimeout`; an idle
   keep-alive connection is closed by `keepAliveTimeout` alone (`timeouts.mts` mode
   `idle-keep-alive`). F-7: `probe-docs.sh` saves the docs entries the version boxes
   quote. F-15: three exercise checks gained tests (`probe-mutants.sh`: 4 mutants die).
9. Plan deviations: Lab A has 20 mutants and Lab B 16 (plan: 8 and 9); the exercise
   checks gained a stand-in request that counts reads and a connection-counting server.

Consequences for Chapter 4.8: (1) baselines 403 and 97; ports from 3671 (3661 is the
only port 4.7 opens); (2) `fail` in `http-server.mts` is replaced, and `HttpError`
and `AppError` meet there; (3) config knobs: `bodyLimit` (default 1,048,576, untested),
the three timeouts, `checkIntervalMs`, the port, the store directory; a default must be
checked by a run (the docs give two `keepAliveTimeout` defaults); (4) the request id
pattern `^[\w.-]{1,64}$` has an untested length bound; listeners for `end`, `close`
and `connection` read no context without `bindContext`; `fetch` fires no
`http.client.*` channel; (5) no process-level handlers and no signal handling (4.11);
(6) not run: proxies, HTTP/2, WebSocket, `431`, `ETIMEDOUT` on connect, `dns.resolve`,
the reset race, `requestTimeout` alone, Windows and macOS, undici 8.14.1; (7) quote
the templates, not the generated 4.7.15 and 4.7.16.

## Chapter 4.8 plan (2026-12-21)

Plan: `course/plans/chapter-4.8.md` (approved automatically, the author's delegation).
Decisions:

1. Section list: 16 sections (why; configuration sources; validating configuration at
   start; operational and programmer errors; structured logging; correlation; redaction; the
   error-to-response mapping; where logs go; process-level failure; lab A (configuration and
   logger); lab B (error mapping, process handlers, wiring); clinic; exercises; interview and
   quiz; summary and key). Nine core sections. Budget 5,970 prose words (Part plan 6,400);
   the answer-key prose is held to 900 (4.7.16 was planned at 850 and ended at 1,533).
   Sections 4.8.13 to 4.8.16 are generated from templates with the 4.7 scripts copied into
   `examples/4.8/` (4.7 review F-11).
2. Deviations from the Part plan: the mapping gets its own section (4.7 deferred it by
   name); `pino` is one comparison table in 4.8.5 from the npm README text (`npm view pino
   readme`, version 10.4.0, not installed, no speed claim); the logger gets `flush()` (the
   Part plan's 4.11 row flushes logs); the lab edits `http-server.mts`, `serve.mts`,
   `package.json` (`dev:server`) and `.gitignore` (`.env`); `serve.mts`'s default port moves
   from 3661 to 3671 (the config default).
3. **Exit codes follow the book convention of 4.5.10 (0 done, 1 failed, 2 bad command line):
   invalid configuration exits 2, an uncaught exception or unhandled rejection exits 1.** The
   BSD `sysexits.h` values (70, 78) are named as the alternative, not adopted. The plan
   author's prototype used 70 and 78 and is not the plan.
4. Test counts: baseline 403 and 97 (re-run 2026-12-21); Lab A +18 = 421 (115); Lab B +19 =
   440 (134). The scratch prototype reached 433 and 127 with 30 tests (feasibility only).
5. Lab design: `loadConfig(env)` over a Zod object (digits-only strings piped to number
   limits, because `z.coerce.number()` reads `""` as 0), `ConfigError` with names only;
   `createLogger({ level, sink, now, base })` with an injected sink, `child`, `flush`,
   redaction by key, `serializeError` with a cause chain, a fallback line instead of a throw;
   `mapError` (`STATUS_BY_CODE ... satisfies Record<ErrorCode, number>`, an `AppError` 5xx shows
   no message, a programmer error is 500 `INTERNAL` with no message, a client that left writes no
   response and logs at `info`); `installProcessHandlers` over an injected target and `exit`
   (log once, exit 1); the 4.7 `fail` function is replaced; `createOrderServer`'s `logger` is
   optional and defaults to a silent logger so the 403 existing tests are unchanged.
6. Tests assert statuses, ids, codes, counts, variable names and listener counts, never a
   duration, a port or a message holding a value; every server test closes its server and
   sockets in `t.after()` and carries `{ timeout: 30_000 }` (4.7 review F-1); the request-id
   length bound gets its test (4.7 review F-4).
7. Observed-only statements to flag "observed on 26.14.0": an unquoted `#` truncating a
   value, a log-only handler exiting 0 (the docs agree), `process.exit` losing queued stdout
   lines through a slow pipe, the pipe queue length, `styleText` returning plain text off a
   TTY, `MaxListenersExceededWarning` having no `code`. Docs against run to print both: the
   `--env-file` and `loadEnvFile` sentences on `NODE_OPTIONS` (not run).
8. Ports 3671 to 3674 reserved; only 3671 is opened (`lab-b-demo.sh`). A slow reader is a
   script with a fixed sleep, not `sleep 1; wc -l`. Memory and timing: counts only.
9. Docs fetched as full `.json` pages (`cli`, `process`, `util`, `errors`, `console`);
   `github.com`, `docs.libuv.org`, `nextjs.org`, `web.dev` blocked; the npm registry is reachable.

## Section 4.8.1 (2026-12-21)

1. The chapter's `::: version` box holds the pinned tool versions and the one fact this
   chapter's text leans on from the start (`--env-file`, `process.loadEnvFile` and
   `util.parseEnv` stable since v24.10.0 and v22.21.0). The plan listed ten more
   version facts for the box; with the 170-word target they are recorded in
   `course/versions.md` (re-read from the docs by `examples/4.8/probe-docs.sh`) and each
   section that teaches one flags it with its own `::: version` callout.
2. The `::: version` box does not name Linux or root (4.7 did not either); the probe
   output has both. The plan's 4.8.1 sentence on `--env-file`'s stability is exact: the
   docs give no stability field, only the "no longer experimental" change entry.

## Section 4.8.2 (2026-12-21)

1. The plan listed `NODE_OPTIONS` in an env file as a docs conflict (`--env-file`
   applies it, `loadEnvFile` has no effect). It was run: the heap limit with
   `--max-old-space-size=64` in the file was 160 MiB through `--env-file` and
   2144 MiB (the no-file value) through `loadEnvFile`. Run and both docs entries
   agree, so the section prints the run and states no conflict.
2. The layering definition names command-line flags as the last layer (`parseArgs`,
   4.5.10) but no run shows a flag layer; the section says so by naming it only.

4.8.3 (2026-12-21): the config schema example reports variable names from
`issue.path[0]`, deduplicated, in schema order (the run printed PORT, LOG_LEVEL,
DATABASE_URL, API_TOKEN for a four-issue environment). The plan's prototype exit codes
70 and 78 are not used: a bad configuration exits 2 (4.5.10 convention), named
`sysexits.h` 78 as the alternative. The example type-checks with
`.default(3671)` after `.pipe` (typecheck ok) and the default applied in the run.

- 2026-12-21, 4.8.4: `Error.captureStackTrace` and `--enable-source-maps` are not taught
  in 4.8.4 (word target 380); not run, no claim made. They move to 4.8.8 or stay named
  only. `JSON.stringify` of an `AppError` printed `{"name","code","retryable"}`, not `{}`
  as the plan said for a plain `Error`: its own fields are enumerable. The example
  imports the real `acme-orders/src/lib/errors.mts` rather than copying it.
- 2026-12-21, 4.8.5: the plan's `log-shape`, `log-levels`, `log-never-throws` and
  `log-error-json` examples are one run, `log-demo.mts`, over a prototype `log.mts`
  (levels are 10 to 40; `stack` and the `util.styleText` pipe fact are left out for the
  400-word target). The pino README says "Very low overhead", and only links a
  Redaction page; the table quotes only what the README text shows. The section is
  generated by `examples/4.8/build-section.mjs` from its template.
- 2026-12-22, 4.8.8: the plan's `map-error.mts` and `map-server.mts` are one prototype
  pair, `error-mapping.mts` (mapper) and `error-mapping-demo.mts` (table plus one
  server), importing the real `AppError`, `ErrorCode` and `HttpError`; `acme-orders`
  is untouched (the lab is 4.8.12). The prototype's logger line has no stack (the 4.8.5
  `serializeError` copies name, message and code), so no stack claim is made. The
  TS7053 workaround from the prototype reproduced under TypeScript 6.0.3 (the compiler
  calls the index `any`); its cause is an inference, not run. Not run: the
  headers-sent `destroy` branch, `Error.captureStackTrace`, `--enable-source-maps`
  (neither moved here; both stay out of 4.8).
- 2026-12-22, 4.8.9: the plan's `stdout-slow-pipe.mts`, `slow-reader.mts` and `exit-flush.mts` are
  `log-burst.mts` (modes natural, exit, exitcode, callback) plus `slow-reader.mts`. Sampled sizes
  live in `log-output-samples*.txt` and are not diffed. The plan's file-sink paragraph, TTY and
  `console.error` merge-or-split stay not run and out of the text.
- 2026-12-22, 4.8.10: examples are `crash-handlers.mts` (five handler policies for a
  timer throw and a rejection, one `policy` mode that logs once with `writeSync` and exits 1)
  and `process-warning.mts`; the plan's `exit-codes.sh` is not built (invalid config exits 2 is
  taught in 4.8.3 and 4.5.10). The run confirmed plan fact 6: a log-only handler leaves the
  process running with exit 0. The `exit code convention` glossary row extends 4.5.10 by
  sentence; the 4.5.10 row is not edited. `--process-timeout` and the capture callbacks are
  named only (not run).
- 2026-12-22, 4.8.11: Lab A files written afresh (the plan's prototype is not in the repo).
  Differences from the plan's sketch: `loadConfig(env, fileText = "")` takes the text of a
  `.env` file and layers it under the environment with `util.parseEnv`, so the precedence
  test exercises the product code (no `process.env` read anywhere in Lab A); the schema has
  nine settings (`PORT`, `DATA_DIR`, `BODY_LIMIT_BYTES`, three timeouts, `CHECK_INTERVAL_MS`,
  `LOG_LEVEL`, `API_TOKEN`; no `DATABASE_URL`, the server has no database), one secret
  (`SECRET_NAMES`), and `ConfigError.names` is not de-duplicated (one issue per key was
  observed). The logger's `Sink` is `(line) => void | Promise<void>` (not the 4.8.5 glossary
  row's `void` alone) so `flush()` can wait; `stdoutSink(out = process.stdout)` takes a
  `TextOut` so a test passes a fake stream; the child shares the parent's pending set.
  `redact` is path-based (a shared object is not a cycle), calls `toJSON` (a `Date` is an
  ISO string) and serializes an `Error` with `stack` and a cause chain of three; `time`,
  `level` and `msg` cannot be overridden by a field. 66 mutants: 63 killed (one cancelled by
  the 30 s limit, one ended by `timeout`), 3 survive (default stream of `stdoutSink`,
  default clock, a printing `silentLogger`). A first run had 3 more survivors; two
  assertions were added. `npm test` 421, `node --test server/test/` 115.
- 2026-12-22, 4.8.12: Lab B files written afresh. `handleError(res, error, log)` (answer and log
  in one place) sits in `error-handler.mts` next to `mapError`; a client that left gets no
  response and an `info` line, a 5xx an `error` line holding the error and a body with the
  code only, a 4xx a `warn` line with code and status. `http-server.mts` takes an optional
  `logger` (silent by default), gives each request a child logger with its tenant, logs an
  `access` line on `res.on("close", bindContext(...))` and loses `fail` and `send`'s unused
  `close` parameter. `serve.mts` loads the configuration from `process.env` with `--dir` and
  `--port` laid over it, exits 2 through `writeSync` on a `ConfigError`, and gives
  `installProcessHandlers` a logger with a synchronous sink (a queued line is lost at
  `process.exit`, 4.8.9). `API_TOKEN` is required by the Lab A schema though nothing reads it
  yet, so the closed 4.7.11 demo script no longer starts without it. The README port line
  (3661 to 3671) was edited. 4.7.11's printed `http-server.mts` is the before picture; the
  excerpts here are titled `// excerpt: path (what)` (style guide section 8) and check-book
  compares no block with a file. Mutants: 78, 15 survive (listed in the section and the
  progress row); `bindContext` on the `close` listener is not needed on Node 26.14.0, as 4.8.6
  found. `npm test` 440, `node --test server/test/` 134.


2026-12-22 Section 4.8.14 (Exercises): the six exercises and their rules are fixed in
`examples/4.8/exercises/*` (the starter comments state each rule). Decided: exercise 5
(`boundedSink`) is the "exercise 5" of 4.8.9; its queue does not count the line in
flight, an idle sink gets a line whatever its size, a warn or error pushes out the
oldest debug or info lines and is itself dropped only when none is left, and the summary
(`log lines dropped`, level warn) is sent when the queue has emptied. Exercise 6 is
checked by `check-main.sh` through `drive-main.mts`; it requires `process.exitCode`
(a timer left by `main` must still run) and an awaited `flush()`. Checks: 61 mutants, all
killed (`probe-mutants.sh`); mutants whose damage cannot be seen (for instance a
non-awaited flush that changes nothing observable) are covered by the driver's
`RETURNED ... written=` line. `npm test` 440, `node --test server/test/` 134 (acme-orders
untouched, not re-run).

2026-12-22 Section 4.8.16 (Summary, cheat sheet, answer key): generated by
`examples/4.8/build-key.mjs` from `examples/4.8/key-template.md` (copy of the 4.7
builder: `@@code`, `@@text`, `@@slice`, `@@evidence@@`; fails on a missing match or a
line over 90 characters; `--check`). Decided: the key's prose is 1,209 words against a
plan of 900 and a report threshold of 1,100, because ten interview notes of at least 60
words are 637 words by themselves; chapter prose is 6,078. The cheat sheet is hand-written
(numbers checked against saved files). Quiz item 7 prints `log-output-samples.txt` as
labelled samples (not diffed). Docs fetched in this chapter: `process`, `cli`, `util`
(probe-docs.sh) and `errors` (probe-error-kinds.sh); the `console` page and the
process-I/O sentence of 4.8.9 have no saved fetch, and the list says so. The 4.7 demo:
`examples/4.7/lab-a-demo.sh` no longer starts without `API_TOKEN` (the Lab A schema of
4.8.11 requires it, recorded in 4.8.12); not re-run here (it needs port 3661). 4.7.11
prints the script's run as it was; a reader who runs it now gets a configuration error
(exit 2), so 4.7.11 needs a one-line note (for example "from Chapter 4.8 on, set
`API_TOKEN`"); closed sections are not edited here, so the author or the 4.8 review
decides. `npm test` 440, `node --test server/test/` 134 (re-run, acme-orders untouched).

## Chapter 4.8 review fixes (2026-12-22)

Review: `reviews/chapter-4.8.md` (20 findings). The "Needs author decision" items were
delegated; each follows the review's recommendation.

1. F-1: the `bindContext` on the `access` close listener stays and is now proved: a test
   with raw sockets (a client that resets mid-body and one that leaves mid-export) fails
   when the listener is unbound (mutant "access listener not bound" dies). The earlier
   wording "not needed on Node 26.14.0" (4.8.12 and the 4.8.12 decision entry above) was
   wrong for a client that leaves, and is corrected in the section.
2. F-3: the request context wins over a caller's `requestId` field, and a child's field
   beats its parent's (`{ ...head, ...extra, ...ids, ...head }`; the id follows the
   fields). `log-correlation.mts` has the same rule; its saved output changed order.
3. F-6: `serve.test.mts` (three spawn tests: exit 2 without values, a flag beats the
   environment, `API_TOKEN` errors) runs `serve.mts` with `process.execPath`,
   `NODE_OPTIONS` removed and a timeout. Counts: Lab A 18 tests (421 and 115), Lab B 23
   tests, `npm test` 444, `node --test server/test/` 138.
4. F-5: mutants (3) to (9) are killed by assertions in existing tests; (1), (10) and (11)
   stay as disclosed survivors. Lab A: 72 mutants, 4 survive; Lab B: 84, 11 survive.
5. F-7: `loadConfig` skips `undefined` environment values (they count as unset).
6. F-8: `API_TOKEN` stays required (it keeps the redaction demo real) and both labs say
   so. `describeConfig` prints `[redacted]`, the same marker as the logger.
7. F-2: Section 4.7.11 is not re-run. It prints the Chapter 4.7 files from
   `examples/4.7/chapter-state/` (snapshots of the 4.7 closing state, taken from commit
   8de3df9) and carries a note about `API_TOKEN`; `examples/4.7/lab-a-demo.sh` sets a fake
   one. The saved 4.7 run output is kept as it was.
8. F-12: Sections 4.8.1 to 4.8.4 are hand-written (no template, no builder). Their blocks
   were checked once by a script, now saved as `examples/4.8/check-blocks.mjs` with its
   output `check-blocks-output.txt`; it covers all 16 sections.
9. F-4: the claim that a failure inside one request never reaches the process handlers
   was false; `examples/4.8/request-throw.mts` shows an awaited route answered by
   `handleError` and a timer's throw reaching the handler.
10. F-15: each interview note is 100 to 116 words, with the follow-up, a trade-off and a
    failure mode; "not run" hedges are in the not-verified list. Prose: 6,974 words.
11. F-11: glossary rows were moved into order; `supervisor` is defined in 4.8.10.

Consequences for Chapter 4.9: the review's list ("Consequences for Chapter 4.9") stands,
with F-1 and F-3 now fixed. Baselines are 444 and 138; the only port opened is 3671
(`lab-b-demo.sh`), so 4.9 takes 3681 onward and free-checks it. A worker thread has an
empty `AsyncLocalStorage`, so its lines carry no `requestId` unless the id travels in
the message; `installProcessHandlers` covers the main thread only and the `writeSync`
crash logger is a main-thread pattern (not run in a worker); a per-worker logger needs
its own `flush()`. 4.11 calls `flush()` at shutdown. Quote the templates, not the
generated sections.

## Chapter 4.9 plan (2026-12-22)

Plan: `course/plans/chapter-4.9.md` (approved automatically, the author's delegation).
Decisions:

1. Section list: 16 sections (why; spawn, execFile, exec and the events; output limits and
   deadlines; shell injection; fork and IPC; stopping a child and the process tree; cluster
   and the shared socket; the worker lifecycle and a crash-loop guard; scaling: cores, memory
   and state; the decision between threads, child processes and a cluster; lab A; lab B;
   clinic; exercises; interview and quiz; summary and key). Nine core sections. Budget 6,030
   prose words (Part plan 6,400); the answer-key prose is held to 1,050 (the 4.8 key was
   planned at 900 and ran 1,209; if it would pass 1,200 the writer reports). **All sixteen
   sections are generated from templates** with the 4.8 scripts (`build-section.mjs`,
   `build-key.mjs`, `check-blocks.mjs`) copied into `examples/4.9/` (4.8 generated 7 to 16 and
   its review F-12 had to add a block checker for 1 to 4). Quote templates, never the generated
   4.8.15 and 4.8.16.
2. Deviations from the Part plan: the decision table is its own section (the brief's one
   comparison); the forked job is `summary-process.mts`, not `export-process.mts` (it counts
   orders per tenant and returns a `Map` over `serialization: "advanced"`, so it teaches IPC
   and does not re-teach 4.4's export); a bounded runner `run-tool.mts` is added (execFile
   with timeout, `AbortSignal`, `maxBuffer`); `worker-main.mts` repeats `serve.mts`'s wiring
   rather than editing a tested, printed and closed file; `serve-cluster.mts` defaults to ONE
   worker because the store keeps orders in a `Map` per process (the plan's run: six `GET`s
   behind three workers returned `404 404 200 404 404 200`); `load.mts` lives in `server/bin/`
   (no tsconfig edit) instead of `server/scripts/`.
3. **Child-process failures map to the existing core code `SUPPLIER_UNAVAILABLE`** with a
   `reason` field (`timeout`, `aborted`, `output-too-large`, `not-found`, `exit`, `signal`); `retryable`
   only for `timeout`. No core change and no new `STATUS_BY_CODE` entry (a new `ErrorCode`
   is a compile error until mapped: 4.8.8).
4. **A worker that exits with `EXIT_CONFIG` (2) is never restarted** (a bad configuration cannot
   heal); a crash loop (more than `maxRestarts` unplanned exits inside `windowMs`, backoff
   doubling) ends in `give-up`, an `error` log and exit 1 of the primary. A planned exit
   (`exitedAfterDisconnect`) restarts at once and is not counted. Shutdown, draining and
   signals stay in Chapter 4.11.
5. Test counts: baseline 444 and 138 (re-run 2026-12-22); Lab A +14 = 458 (152); Lab B +14 = 472
   (166). The scratch prototype reached 461 and 155 with 17 tests (feasibility only). Tests
   assert counts, states, reasons and exit codes, never a rate, a duration or a per-worker
   split; no test depends on `PORT=0` (the config forbids it: the real server is the demo's
   job); a test that starts a process closes it in `t.after()` and carries `{ timeout: 30_000 }`.
6. Ports: 3681 to 3684 reserved (all answered `000` to `curl` on 2026-12-22); only 3681 is
   opened, by Lab B's demo. Every other example that listens uses 127.0.0.1 and port 0 (a
   cluster's workers share one port).
7. Measurements: only shapes are claimed (four workers beat one on a CPU-bound route and do not
   on an I/O-bound one); rates, percentiles, RSS, the `SCHED_NONE` split and the start time are
   samples from a 4-CPU sandbox whose load generator shares the CPUs. `autocannon` 9.0.0 is
   named; it installed in a temp folder (exit 0) and may be run once from there, never a
   dependency of the repo.
8. Findings the writers must handle: `subprocess.timedOut` is documented (v26.14.0) and exists
   at run time but `@types/node` 26.6.6 does not declare it (TS2339); `process.send` is
   optional in the types (TS2722); the sandbox's PID 1 does not reap orphans (a grandchild
   stayed `Z`), so zombie text is labelled as this sandbox's property; DEP0209
   (documentation-only, v26.8.2) says `signal` is for cancellation and deadlines, not for
   disposing of long-lived children; DEP0190 (runtime since v24.0.0) warns when `args` go with
   `shell`.
9. Open items inherited from the 4.8 review and kept as "not run": `fs.writeSync(1, ...)` in a
   worker thread, concurrent appends and compaction from several processes, container log
   collectors, Windows and macOS, Node.js 26.15.1, `NODE_CLUSTER_SCHED_POLICY`, `sendHandle`.

## 2026-12-22 Section 4.9.5 (plan against run)

- The plan lead "a `Buffer` arrived as a `Uint8Array` under `'advanced'`" was not
  reproduced: `examples/4.9/ipc-modes.mts` showed `Buffer.isBuffer` true in the child
  and in the parent (child to parent), constructor name `Buffer`. The docs list Buffer.
  The book reports the run only and takes no side beyond it.
- `process.disconnect` is optional in `@types/node` like `process.send`; the examples
  call `process.disconnect?.()` after the guard on `process.send` (narrowing does not
  survive into the next statement of a callback for the other method).

## 2026-12-22 Section 4.9.6 (plan against run)

- The plan lead "the zombie stayed `Z` because this sandbox's PID 1 does not reap" did
  not hold as stated: in `examples/4.9/stop-tree.mts` the group-killed grandchild was `Z`
  with `PPID 1` after 500 ms and gone within 5 s in both saved runs. The book says the
  delay is a property of this sandbox (process 1 is `process_api`) and that the cause
  is an inference. Later sections must not say "PID 1 never reaps here".
- Zombie observed with `ps` only; the `python3` parent probe and `Symbol.dispose` were
  not shown (word budget).

## 2026-12-22 Section 4.9.11 (Lab A: plan against run)

- **Abort escalates to `SIGKILL`.** In the lab prototype's shape (`execFile` with
  `killSignal: "SIGKILL"` and `signal`), the first demo run hung: the `execFile` abort
  rejected at once with `AbortError` while the child, which ignored `SIGTERM`, kept
  running (observed on 26.14.0; the docs read do not say which signal an abort sends).
  `runTool` therefore adds an `abort` listener that calls `child.kill("SIGKILL")` and
  handles an already-aborted signal; the abort test uses a child that ignores `SIGTERM`,
  `SIGINT` and `SIGHUP`, and waits for the child to be gone (the call rejects first).
- **Unknown start failures are not wrapped.** `runTool` maps the six reasons; any other
  error (a directory is `EACCES`) is rethrown untouched as a bug, not an operational
  failure. The message of a `ToolError` is `<program> <what happened>` and never holds
  the arguments; exit code and signal are in `cause`.
- **`ToolError` takes `(reason, subject, cause)`** and builds its message from one table
  (`runSummary` reuses it with the subject "summary job"); no `ErrorCode` and no
  `STATUS_BY_CODE` change (plan deviation 3 kept).
- **`runSummary(dir, requestId, { timeoutMs, signal, onSpawn })`**: `onSpawn` is added
  (the plan lists none) so a supervisor or a test can see the child; the tests need
  its pid. The restored context carries `tenantId: "*"` because a summary spans tenants.
  A named pipe (`mkfifo`) as the log holds a child mid-job for the SIGKILL, timeout and
  abort tests (Linux and macOS only). The child's stdout and stderr are dropped
  (`stdio: ["ignore", "ignore", "ignore", "ipc"]`).
- **The tests' request-id test cannot tell the context from the message** (a mutant that
  echoes `message.requestId` survives); said in the survivors. Tests: 8 + 6 = 14 as
  planned; `npm test` 458 and `node --test server/test/` 152 (both run).
- **Mutants: 88, not about 12**, 20 survivors disclosed; hang-type mutants (no timeout,
  no `killSignal`, `shell: true`, dropped arguments) end at the 30 s test limit or by
  `timeout`; with `t.after()` removed, the `killSignal` hang left one child, killed by pid.

## 2026-12-22 Section 4.9.12 (Lab B: plan against run)

- **A planned exit is left alone, not restarted at once.** The plan's policy test said
  "a planned exit restarts at once and is not counted"; 4.9.8's `restart-loop.mts`
  already returned `leave` for `exitedAfterDisconnect`, and a worker told to stop that
  came back would defeat the stop. `Decision` has three actions: `leave`, `restart`
  (with `delayMs`) and `give-up` (`crash loop` or `invalid configuration`).
  `createRestartPolicy({ maxRestarts, windowMs, backoffMs })` is stateful inside (the
  crash times) but takes the time as an argument; the `maxRestarts + 1`th crash inside
  the window gives up; a crash exactly `windowMs` old has left the window.
- **`runPrimary` takes `{ cluster, workers, policy, log, onGiveUp, now?, delay? }`** (the
  plan's list had `delay` and `now` too). `delay(ms, run)` returns its cancel function:
  a pending timer would keep the primary alive. `stop` cancels pending restarts and
  removes the listener but does not stop workers (Chapter 4.11). `ClusterLike` is
  `fork`, `on("exit")` and `off("exit")`; `node:cluster` satisfies it with no cast.
- **The primary does not validate the configuration; each worker does.** A worker with
  a bad configuration exits 2 (stderr names the variables), the policy gives up and the
  primary exits 2; `WORKERS` is validated by the primary (`workerCount`, exit 2 naming
  `WORKERS`). `--workers` beats the environment, as `--port` does in `serve.mts`.
- **Test split 4 + 6 + 2 + 2 = 14, not 4 + 5 + 2 + 3.** The primary's planned-exit and
  `EXIT_CONFIG` case and the `workerCount` case are tests of their own; the load file's
  empty-input case is a line of the percentile test, and the 24-sample p99 case too.
  `percentile([])` throws `RangeError` (the 4.9.9 copy returned `undefined`). `load.mts`
  guards its command line with `import.meta.main` so a test can import `loadRun`.
- **Tests give workers a bad `PORT` as a net**: a mutant that let the primary accept a
  bad `WORKERS` would start workers that stop on `PORT`, never ones that listen (the
  config forbids `PORT=0`, so a listening test would need a fixed port). The mutant
  probe opened no port. `t.mock.timers` mocks `setTimeout` for the one test that runs
  the primary's own timer.
- **Demo outputs**: `lab-b-demo.sh` (port 3681, the real `serve-cluster.mts`) and
  `lab-b-policy.mts` (the primary over a real cluster of the crasher fixture, three
  modes: `crash-loop`, `config`, `stop`) give the crash loop, `EXIT_CONFIG` and the
  planned-exit and `stop` cases; the crash-loop and `EXIT_CONFIG` cases are not
  reachable through `serve-cluster.mts` because the server has no crash route (plan).
  The load lines (`/health`, 400 requests, 16 connections, 1 and 3 workers) are samples
  in `lab-b-load-samples*.txt`; three workers were not faster than one on `/health`
  (the handler is tiny and the generator shares the 4 CPUs).
- **Plan facts re-run**: `404 404 200 404 404 200` again (real `serve-cluster.mts`, 3
  workers); a `kill -9` worker was replaced as a new worker id (4) after 200 ms; SIGTERM
  to the primary left no worker alive (observed, Chapter 4.11).
- **Edits to earlier files: one README line** (the plan lists it); no `dev:cluster`
  script (`node server/bin/serve-cluster.mts` is short enough); `package.json` untouched.
- **Mutants: 185, 143 killed, 42 survivors disclosed.** The two runs gave the same
  verdict for every mutant; the failed-test count of one differed (`restart starts two
  workers`: 3 and 2), a timing-dependent real-cluster test. A hang ends at the 30 s test
  limit or by `timeout`; no run left a process, **also with the `t.after()` kill
  removed** (unlike Lab A): the workers exited once the killed primary's channel closed
  (observed; the closed channel is the likely cause, not run). First pass: 185 mutants,
  57 survivors; the weak points that were test gaps (no clock injection, level and
  pid of log lines, `percentile` rank rounding, concurrency, a thrown request, the
  default timer's delay, a crasher's exit code) got assertions inside the 14 tests.
- **Glossary**: two rows (`ClusterLike` (`runPrimary`), `workerCount` (`WORKERS`)); the
  plan names no term owned by 4.9.12. Running count of the chapter's added rows: 23
  planned + `bounded runner`, `ToolError`, `decision rule` + these two.
- **Demo `left` count**: one probe run printed `left: 1` for the final strict `pgrep` (a
  process on its way out; not reproduced in six runs with a listing). The demo now waits up
  to 3 s for the count to reach 0 and prints it; the saved runs show 0.

## 2026-12-22 Section 4.9.16 (ceiling raised)

- The plan's 1,050-word target could not hold: the ten interview notes alone were 1,011
  words, and the 4.8.16 equivalent ran 1,684 prose words. The coordinator raised the
  ceiling to about 1,800 (hard limit 1,850). Result: 1,494 prose words; chapter 4.9
  6,281 of 7,000, leaving about 700 for review fixes.
- Typos in `examples/4.9/quiz/interview-notes.md` (a stray "3 again." paragraph and a
  duplicated "5.") were fixed; the book text lives in `key-template.md`.
- The cheat sheet is hand-written from saved lines; its ranges (97-98 and 575-595 rps,
  1,368-1,417 on the I/O route, thread 34-42 ms, child 58-73 ms) are min-max of saved
  samples. No new glossary terms.

## 2026-12-23 Chapter 4.9 review fixes (author delegated every decision)

- **Shared port (F-1).** A thread pool behind one accepting thread is the `worker_threads`
  page's own design (a `net.Server` in `transferList` moves the listening socket; no
  version is given); the plan's "never" was wrong and the first draft's "not run" was
  unexplained. 4.9.10 now says: a move is not a share, the cluster is the tested way, the
  thread pool was not run. No thread-pool lab (it would exceed the cap).
- **`ToolError` messages (F-2).** An argument value must never appear in a message (the
  4.8.7 rule on secrets); tests: the six messages as a table and an exit whose argument
  stands for a secret. `summarize` is extracted from `loadRun` (exported, no clock) so the
  report line is tested with fixed numbers; `+2` as `WORKERS` and a 404 are tested.
  Not killable, listed with reasons: A6 (abort listener without `once`), A10 (nothing
  reads the restored tenant), A12 (only an abort emits `error`), A13 (piped output, the
  job writes none), A14 (the child sends one reply). The author asked for A10, A12, A14
  to be killed; no input of `runSummary` reaches them, so they are listed, not hidden.
  Extra kills: the listener-removed test and `child.kill()` in the SIGKILL test.
- **`execFile` abort (F-3).** The docs do say an abort is "similar to calling .kill()";
  `killSignal` has no `execFile` description. `child-abort.mts` is the saved run.
- **Scheduler-dependent output (F-4).** `probe-scale.sh` renames worker ids `W1`, `W2`, ...;
  numbers that vary stay in the samples files. `samples.mjs` computes every range the
  prose and the cheat sheet quote (F-5), so the figures cannot drift.
- **Broken sources (F-10)** are under `examples/4.9/broken/` with their own tsconfig.
- **Checkpoint (F-19).** `lab-a-checkpoint-output.txt` deleted: a suite total at "Lab A
  time" cannot be reproduced in the final tree; totals are Lab B's checkpoint. Mutant
  scripts match leftovers by command line and working directory (an orphan has no `-P`
  parent), and say to run in a copy; both were run in a scratch copy.
- **4.9.5 cuts (F-20):** sending to an exited child and `NODE_OPTIONS` inheritance were
  cut for words (the 4.9.6 cuts were recorded earlier); now one "Not run" line each.
- **Test counts:** Lab A 16 tests, Lab B 16: `npm test` 476, `node --test server/test/`
  170 (baseline 444 and 138).
- **Words:** chapter prose cut back with the review's optional cuts plus a shorter
  checklist (dropped from 4.9.16) and tighter fixes; see the word count in progress.md.


## Chapter 4.10 plan (2026-12-23)

Plan: `course/plans/chapter-4.10.md` (approved automatically, the author's delegation).
Decisions:

1. Section list: 16 sections (why; the memory of a process; the garbage collector as seen from
   outside; CPU profiles; timing a hot path; heap snapshots (capture and cost); reading a heap
   snapshot; six leak shapes; what is not a fix; diagnosing a live process safely (the decision);
   lab A; lab B; clinic; exercises; interview and quiz; summary and key). Nine core sections.
   Budget **5,990** prose words (Part plan 6,400); the answer-key prose is planned at **1,400**
   (the 4.9 key planned 1,050 and ran 1,494; if it would pass 1,600 the writer reports). **All
   sixteen sections are generated from templates** with 4.9's scripts (`build-section.mjs`,
   `build-key.mjs`, `check-blocks.mjs`, `samples.mjs`) copied into `examples/4.10/`.
2. **No Chrome DevTools**: no browser session is used (the Part plan's open question). Every
   `.cpuprofile` and `.heapsnapshot` is read by a script, and the book says "not run" wherever
   DevTools would show the same numbers; the reader script's dominator and size rules are
   **this book's approximation**, not DevTools' (the source is on a blocked host).
3. Deviations from the Part plan: the leaky route is a **test fixture** (`server/test/fixtures/
   leaky-handlers.mts`, six shapes with fixed twins, proven by six tests that fail on the leak),
   not `examples/4.10/`; the fix is a **12-line bounded map**, not the core `LruCache`, because no
   server code caches anything and **the core does not export `LruCache`**; `request-timing.mts` is
   dropped (a mark per request is the leak 4.10.5 and the clinic teach; the `diagnostics_channel`
   subscription is exercise 6); `diag.mts` is split into `diag-config`, `memory-sampler`,
   `snapshot-trigger`, `diag-server`.
4. **A second config schema, `loadDiagConfig`, and no edit of `config.mts`**: `config.test.mts`
   `deepEqual`s the whole `loadConfig` result, so new keys in `configSchema` would break a
   closed 4.8 test (and 4.8.3 prints the file). The same pattern and the same `ConfigError` are
   reused; the seven-line `limit` helper is duplicated and the duplication is named as a cost.
5. **No edit of `http-server.mts`, `serve.mts` or `worker-main.mts`**: the diagnostics endpoint
   is a **separate `http.Server` on `127.0.0.1`**, off by default (`DIAG_ENABLED`), started by a
   new `bin/serve-diag.mts` that calls 4.9's `startWorker`; token-guarded in constant time; its
   snapshot trigger refuses when `heapUsed` is above `SNAPSHOT_MAX_HEAP_MB` (the capture needs
   about twice the heap) and when called again inside `SNAPSHOT_MIN_INTERVAL_MS`; files mode 0600
   in a mode 0700 folder with a fixed name pattern. It is per process: not wired into a cluster
   (a worker would bind the same port); a cluster is diagnosed by signalling one worker's pid.
6. **A leak test counts live objects with `v8.queryObjects` and asserts a bound; it never reads
   `heapUsed` or `rss`**; the leaky variant is asserted to leak and the fixed one not, so
   reverting a fix fails a test.
7. Test counts: baseline **476 and 170** (re-run 2026-12-23 in the real tree, git clean);
   Lab A +17 = **493** (187); Lab B +16 = **509** (203). **Targets, not results**: no lab file was
   written in the plan (only the two readers and the leak harness were probed); the writers report
   the real counts.
8. Ports: **3685 to 3688 reserved** (all answered `000` to `curl` on 2026-12-23); only 3685 (the
   leaky app) and 3686 (the endpoint) are opened, by Lab B's demo; the endpoint's default port is
   **3672**; every other server listens on port 0.
9. Measurements: only shapes are claimed (a snapshot blocks the loop and raises the RSS well above
   the heap; the floor rises for a leak and not for its fix); GC counts, pauses, snapshot seconds,
   peak RSS and profile sample counts are samples from one saved run; the **overhead of a profile
   or a report is not measured and not claimed**.
10. Snapshots, profiles and reports are **never saved in the repository** (only printed
    summaries); they hold data: fake secrets only; a probe that searches an artifact for a secret
    does not contain the secret as a literal in its own command line (the plan's first attempt did).
11. Closed promises 4.10 must keep (from 4.1.9, 4.1.11, 4.3.6, 4.5.3, 4.6.4, 4.6.10, 4.7.16, 1.9.3,
    1.9.8, 1.9.10, 4.9.16): `getEventListeners`, `--trace-warnings`, `process.getActiveResourcesInfo()`,
    a slow-handler profile, the `LoopProbe` served by an endpoint, secrets in a snapshot, the
    two-snapshot comparison (the book says **three**, and why). `diagnostics_channel` is the 4.6.9
    row and is relied on, not redefined; `queryObjects` is the 1.9.3 row.
12. Glossary: **31 rows planned** (29 if the sampler and the trigger merge into the endpoint
    row); no existing row is edited. **"Detached object" is defined as a browser notion** with the
    measured Node.js fact (`detachedness` 0 for all nodes of the probed snapshot).

## Section 4.10.1 (2026-12-23)

- `examples/4.10/samples.mjs` tests `process.argv[1]` against its own path instead of
  `import.meta.main` (Stability 1; the 4.10 plan forbids copying it before a callout
  exists). It starts with no ranges: each section that quotes a varying number adds its
  extraction (`both` and `grab` are exported for that).
- Plan versus run: `v8.startHeapProfile`'s docs entry carries no stability value in the
  v26.x JSON (the plan said Stability 1). Sections 4.10.6 onward say "added v26.1.0" and
  do not claim a stability value for it; `v8.setHeapProfileNearHeapLimit` is Stability 1.
- The 4.10.1 version box keeps only tool versions and `v8.startCpuProfile` (150-word
  target); the remaining version facts are in the `course/versions.md` block.

## Section 4.10.2 (2026-12-23)

- Plan versus run: the OOM child at `--max-old-space-size=48` printed `46.3 (49.5) -> 46.3
  (49.5)`, not the plan's 46.9; the exit status is `SIGABRT` with `code null` to a Node.js
  parent and 134 only to a shell (`oom-samples.txt`). The text and times of V8's report are
  samples; the section's diffed `oom-output.txt` asserts only the shape.
- Not taught, to hold 340 words: `--max-old-space-size-percentage`, `constrainedMemory()`,
  the 13 heap spaces, the 96 MiB what-if (4.10.9).

## Section 4.10.3 (2026-12-23)

- Plan versus run: the plan's `Mark-Compact` kind appears only in the OOM trace (4.10.2); a
  400,000-row loop printed `Scavenge` and `Incremental Mark-Compact`; the guide prints
  `Mark-sweep` and no `pooled` field. The section's `::: version` callout reports all three
  and picks no side. The `'gc'` entry count was 14 (plan: 13, a sample).
- The floor is forced with `gc()` under `--expose-gc` (1.9.2) instead of `v8.queryObjects`,
  which prints an `ExperimentalWarning` in 26.14.0 (glossary, 1.9.3). The stable
  `gc-floor-output.txt` holds only the verdict; the columns are a sample.
- Not taught, to hold 340 words: `v8.GCProfiler` (named, docs sentence quoted, not run),
  `v8.setFlagsFromString('--trace-gc')`, a loop-delay run under GC (cross-reference 4.1.8).


## Section 4.10.4 (2026-12-23)

- Open decision L5 (whose gap a sample owns): the V8 / DevTools profile-format page is not
  reachable here (proxy refused chromedevtools.github.io). The `@types/node` 26 comment says
  `timeDeltas` are "Time intervals between adjacent samples in microseconds. The first delta
  is relative to the profile startTime." The section charges a sample the gap after it
  (`timeDeltas[i + 1]`) and says so as the script's own choice, not checked against DevTools.
- Plan versus run: `handle` was present in the profiles (no inlining observation), so the
  `--no-turbo-inlining` run and the `k2.mts` GC run were dropped; the GC pseudo-frame comes
  from the main workload. No folded-stacks script, no `--cpu-prof-interval` run (docs
  sentence only). Capture uses the callback `Session` (Stability 2 module) to avoid the
  Stability 1 Promises API.

## Section 4.10.5 (2026-12-23)

- Lead L8 (a warning at one million buffered marks) is **left out**: the v26.x `perf_hooks`
  JSON has no such sentence and the 1,000,001-mark loop was not run, so the section
  says nothing about it. The buffer trap is taught from the docs sentence ("should be cleared
  ... manually"), 40,000 marks and 20,000 measures, and `clearMarks()` / `clearMeasures()`.
- Plan versus docs: the plan said `timerify` of an async function is "observed, docs not
  explicit"; the docs are explicit (a `finally` handler reports the duration once the promise
  settles). The run agrees (mean 50.6 ms for a 50 ms wait); both are in the section.
- Scope of "a mark per request": taught here as a 20,000-iteration loop (counts, `heapUsed`
  in a samples file); the per-request framing with 60,000 entries after 20,000 requests stays
  with the clinic (Section 4.10.13), not repeated here.
- `channel-timing.mts` keeps the start time in a `WeakMap` keyed by the request (forward
  reference to Section 4.10.9). Payload keys (`request, response, socket, server`) were read
  from the docs and printed by the run. The built-in HTTP channels are Stability 1 in the
  docs; `diagnostics_channel` itself and `tracingChannel` (stable v26.8.0) are Stable.
- Request durations are not printed (count and "all >= 0" only). Exercise 6 (`/debug/timing`)
  and the lab drop of `request-timing.mts` are unchanged.

## Section 4.10.6 (2026-12-23)

- Docs against run, both reported, no side picked: the `v8.writeHeapSnapshot` docs give the
  default name `Heap-${yyyymmdd}-${hhmmss}-${pid}-${thread_id}.heapsnapshot`; on 26.14.0 the
  call with no argument wrote `Heap.<date>.<time>.<pid>.<tid>.<seq>.heapsnapshot`, the
  pattern of the signal's docs example (examples/4.10/snapshot-write-output.txt).
- Plan versus run: the plan's 107 MB, 2.3 s gap and 2.9 times were one sample; the two saved
  runs gave 87 MB, 1.7 to 2.3 s and 3 to 3.1 times. Sections 4.10.7 onward quote shapes and the
  saved ranges only.
- Not run in 4.10.6 (named from the docs, said so): `--heap-prof` (a probe is cheap if 4.10.10
  has words), a cluster worker's signal, a worker-thread snapshot, `exposeInternals`,
  `exposeNumericValues`, the effect of `--diagnostic-dir` on snapshots. `v8.startHeapProfile`
  is mentioned only as added in v26.1.0 (no stability claimed).
- `snapshot-signal.mts` reads `/proc/<pid>/status` (Linux only) for VmRSS and VmHWM and stops
  if a snapshot file passes 150 MiB.

## Section 4.10.7 (2026-12-23)

- The reader (examples/4.10/snapshot-reader.mts) is a standalone example; the lab's tested
  `heap-summary.mts` (Section 4.10.12) is not created here. Rules: weak and shortcut edges
  dropped, iterative dominators, retained size summed up the dominator tree, groups by
  constructor name, string-like nodes masked as `(string)`, edge names printed only for
  context and property edges. Pinned by a hand-built graph; DevTools' rules were not read.
- Plan versus run: the first reader run counted 1004 `LeakedOrder` nodes (two closure and two code nodes
  share the name); the reader now labels closures and code `name (type)`
  and masks string-like nodes, giving 1000, 2000, 3000. Sizes of the 5,000-object table in
  the plan were not re-quoted.
- Not run (said or left out): DevTools views, `detachedness`, the weak-edge-counted,
  string-leak and no-warm-up what-ifs (word budget; 4.10.12 may take one).

## 2026-12-23: Section 4.10.8 (leak shapes)

- The harness is `examples/4.10/leak-shapes-lib.mts` (six handlers, variants `leaky`,
  `fixed` and trap variants) and `leak-shapes.mts` (one child per row); Section 4.10.12's
  lab ships the tested fixture in acme-orders.
- The three-snapshot runs use 200 requests per step: the 4.10.7 reader took 19.7 to
  23.3 s (samples) to summarise three timer snapshots and under a second for the other
  shapes; the cause was not investigated (the reader's file was not changed).
- Retainer paths are not printed here: the emitter's varied between two runs, the
  context shape's ran through the tick queue; the grown constructor names are diffed.
- A leak test asserts the live count from `queryObjects`, never `heapUsed` (Lab B).

## 2026-12-23: Section 4.10.9 (what is not a fix)

- The Node.js v26.x `v8`, `cli` and `globals` JSON pages do not mention `WeakRef` or
  `FinalizationRegistry` (saved search); the section quotes MDN for both.
- The 96 MiB what-if left by 4.10.2 is run in `bigger-heap.mts` (flags 48 and 96); the
  counts reached are samples, only the SIGABRT outcome and "larger limit kept more" are
  diffed.
- The weak-cache table is a sample file: after one collection one record stayed alive
  in both runs; the cause was not investigated.

## 2026-12-23: Section 4.10.10 (diagnosing a live process)

- The decision table is by tool (memory sample, report, CPU profile, snapshot by signal,
  near-limit snapshot, inspector) against loop and memory cost, secrets and a verdict, not
  by symptom as the chapter plan drew it. Cells say "not measured" or "not run" where no
  run or docs sentence backs them; the verdict column is labelled a judgement.
- A diagnostic report file was mode 644 here, a snapshot's 600; the cause (umask) is an
  inference, not run.
- `--heapsnapshot-signal` reached a cluster worker: a signal to one worker's pid wrote one
  file with that pid. The report's own signal flags and `--report-on-fatalerror` are named
  from the docs, not run.

## 2026-12-23: Section 4.10.11 (Lab A: a guarded diagnostics endpoint)

- Plan targets reached, not forced: 17 new tests (4 + 4 + 4 + 4 + 1); `npm test` 493 and
  `node --test server/test/` 187 (baseline 476 and 170); `npm run typecheck` 0.
- `DIAG_PORT` is 0 to 65,535, not 1 to 65,535 as the plan said: 0 means any free port, so
  a test or a demo can ask for one. `loadConfig` (the order server's `PORT`) is unchanged
  and still refuses 0. Default 3672 (free-checked with curl, answered 000).
- A sample has five numbers (`at`, `rss`, `heapUsed`, `heapTotal`, `external`), not six:
  `v8.getHeapStatistics()` has no `arrayBuffers` key (its keys were printed in a scratch
  run, not saved) and `process.memoryUsage()` is the call the docs call slow.
- The answer of `/debug/memory` adds `heapSizeLimit` to the plan's list (latest, `growth`,
  `floorRising`, a sample count).
- Files written: the snapshot gets an explicit `chmod 0600` and the folder `chmod 0700`
  (also when it already existed). 4.10.6 observed 0600 from `writeHeapSnapshot()`; the
  docs were not read for it, so the lab does not rely on it.
- Added to the plan: `startDiagServer` (binds `DIAG_HOST`, loopback, through the order
  server's `listen`) so that a test reads `address()`; the request id is generated and a
  caller's `x-request-id` is ignored; the access line logs a route name, never caller text;
  an empty token is refused by the factory; the `Bearer` scheme is matched without regard
  to letter case (RFC 9110, from memory: not re-read).
- Constant time cannot be seen from behaviour. The tests pin it in two ways: wrong tokens
  of the same, a longer and a shorter length answer 401 (a raw `timingSafeEqual` would
  throw), and the source of `diag-server.mts` must contain `timingSafeEqual(`. A mutant
  that swaps in `===` is killed by the second only; this is stated, not hidden.
- Only the earlier `acme-orders` file touched: `README.md`, one line. No `dev:diag` script
  (the command is one line). `config.mts`, `http-server.mts`, `serve.mts` and
  `worker-main.mts` are not edited; `serve-diag.mts` calls 4.9's `startWorker` and then
  starts the endpoint only when `DIAG_ENABLED` is true (one process: a cluster worker would
  bind the same port, Section 4.9.7).
- Mutants: 189 run in a scratch copy of `acme-orders` (a `node_modules` link; the real tree
  checked unchanged), the whole script twice with the same verdicts: 162 killed by the
  tests, 27 survived (list and reasons in the saved output). Of the 27, 9 are wiring in
  `serve-diag.mts` that the tests do not start and the demo's output catches (the probe runs
  the demo against each); 3 remove a test's own cleanup (the probe counts the temp
  entries left: 4, 6 and 1); 15 are listed with reasons (equal-valued fields, an
  equivalent filter, a hash name, the logger's redaction, a mode that `chmod` fixes at once,
  an unreachable guard, and four that neither tests nor demo output observe).
- A first pass of the mutants (with fewer assertions) led to test changes, all kept: a
  failed assertion before `stop()` left a real timer running (the process hung until
  `timeout`), so `t.after()` stops it; `start()` registered its temp-folder cleanup after
  `listen`, so a failed `listen` would leave it, now registered first; assertions were
  added for the exact keys of the access line, the exact route names, the lower-case
  scheme, a window count that differs between 4 and 6 samples, the first step of
  `floorRising`, a retention list that sorts by number and an unrelated `heap-5.*.bak`
  file, a pre-existing folder of mode 0755, a failed write that must not start the
  interval, and the real default clock and `heapUsed`. That first pass is not saved.
- The hang mutants end by `timeout` (exit 124) and left no process behind (0 by pid): GNU
  `timeout` signals its whole process group. The 4.9 lesson (a child left by a missing
  `t.after()`) did not reproduce here; the temp-entry count shows the leak instead.
- The demo uses ports 3685 to 3688 (order and diagnostics, then a child with the endpoint
  not enabled), all free-checked with curl before the run.
- Glossary: three rows (`guarded diagnostics endpoint`, `memory sampler`, `snapshot
  trigger`), not merged.

## 2026-12-23: Section 4.10.12 (Lab B: the summariser, a leaky fixture and a leak hunt)

- The 4.10.7 reader's dominator loop made one pass per timer (200 timers: 200 passes;
  600: 600; the cache shape: 5), so it was quadratic: 600 timers took about 10 s. The
  lab reader uses Lengauer and Tarjan's algorithm (simple version, iterative DFS and
  path compression). 600 timers: about 145 ms. Equal counts and shallow sizes on 8,146
  rows. That timers form a chain is an inference, not run. The 4.10.8 finding is fixed
  in the lab reader; the 4.10.7 file is not edited (earlier files are read-only).
- A nested object of one name is counted once in its row's retained size (the 4.10.7
  reader counted it twice).
- `diffSnapshots` takes three row lists (summaries), not snapshots, and a `minStep`;
  the command gained `--min N` because JIT rows (`(code)`, `system / ...`) grow by about
  110 per step even in the fixed variant. The demo uses 500-request bursts and
  `--min 400`.
- `parseProfile` and `readProfile` were added; the command exits 1 for an unreadable
  file or an unknown layout (one line on stderr), 2 for bad arguments (usage).
- The fixture makes one record per case (`make()`): a record shared by the cases is
  captured by every closure of the function scope, so even a callback that never names
  it would keep it alive (found by a surviving mutant). `handle` returns the request id
  it read from the real context; `keptIds`, `listenerCount` and `reset` are exported;
  `QuoteRecord` takes a request id.
- Leak tests assert exact fixed counts (10 for the bounded shapes, 0 otherwise), not
  "at most", and watch for `MaxListenersExceededWarning`.
- The demo prints only deterministic rows; generic rows (varying by +-1) go to the
  samples file. Ports 3685 and 3686, free-checked with curl. A snapshot rate limit of
  2 s makes the demo sleep 2.5 s between bursts.
- `examples/4.10/lab-b-reader-speed.mts` added (old reader with a pass counter against
  the lab reader).
- Counts: 16 new tests (6 + 3 + 1 + 6); `npm test` 509 and `node --test server/test/`
  203 as planned (see progress.md for the saved run).
- No README edit for Lab B. The `queryObjects` ExperimentalWarning on 26.14.0 is
  already covered in Section 4.10.8.
- Glossary: two rows (`heap summary (summariseSnapshot)`, `leak test (live count)`).
- Saved mutant outputs: the final echo line was shortened after the two identical runs
  (to keep the printed block within 90 columns) and the same edit made to both saved
  outputs; no verdict changed. The reader-speed example was re-run twice after its
  message was shortened for the same reason.
- Survivors (41 of 245): 16 in the lab files and tests, each with a printed reason
  (equivalent: `clearTimeout` clearing an interval, the in-checks before `typeof`,
  the unknown-option check; unmeasured: time-only changes, record size; test
  cleanups that cannot assert themselves), and 25 in the demo-only server, 15 of them
  caught by the demo. "Bucket not emptied" is not proven equivalent.

## 2026-12-23: Section 4.10.13 (common mistakes and debugging clinic)

- Case 4 kept with a corrected diagnosis. The plan's lead said a heap snapshot's
  constructor table shows small `Buffer` objects and not the bytes. The run shows both:
  `Buffer` rows are small (shallow 0.1 MiB for 604 nodes) and the bytes are a separate
  `system / JSArrayBufferData` row (39.3 MiB), counted by the 4.10.7 reader. The
  "leak only a floor shows" fallback was not used.
- Section 4.10.2 said a snapshot "sees only the first kind" (heap fields). That is
  contradicted by this run; the sentence now points to Section 4.10.13. Template and
  book file changed, nothing else.
- Case 1 uses `AsyncLocalStorage.bind` (the name in 4.10.8), not the plan's `bindContext`.
- No fifth case (word ceiling); no glossary rows (no term is owned here).

## 2026-12-23: Section 4.10.14 (exercises)

- Exercise 6 has no learner-written test: the check holds the missing-token 401, wrong
  token, other scheme, bare token, 405 and `allow` cases, and one source check that the
  copy still calls `timingSafeEqual` (as Lab A pins constant time). The route lives in a
  scratch copy (`diag-copy.mts`); acme-orders is not edited.
- `startTiming` ignores `/debug/` urls (the endpoint is not timed) and reports
  milliseconds from a histogram of nanoseconds; the check warms up before timing starts,
  because a cold first batch made one percentile mutant survive in one probe run.
- Exercise 5 is two files: `cache.mts` (fix `close()`) and `leak-check.mts` (`leaks()`),
  checked against five given versions in `refs.mts` (the leak, two half fixes, and two
  that leak one thing from one cache in fifty).
- `queryObjects` prints an ExperimentalWarning (Section 4.10.8); `check-guard.mjs`
  removes the default warning printer so the saved output is stable.
- Probe: 101 mutants in a scratch copy, run twice with identical output: 97 killed, 4
  survived, none hung. Survivors are equivalent: the short-input guard of
  `growthPerMinute` (variance 0 returns 0 anyway), the two heap-mean changes (constants
  cancel in the covariance; algebra, not a proof run) and the missing `format` of
  `queryObjects` (the default is a count, shown by a proof line). Survivors of earlier
  probe versions (sweep boundary, sweep cadence, unref'd timer, 0 ns record, token
  compare, one-leak thresholds) were killed by strengthening the checks, not accepted.
- No glossary rows: the section defines no term (mutant is Section 4.2.15; folded stacks
  are in Section 4.10.12's code).

- 4.10.15 (2026-12-23): questions only, as 4.9.15. The section prints `quiz.mts` and the
  nine questions; the saved lines (`quiz/quiz-output.txt`, run twice, identical) are
  not printed, because each is an answer; 4.10.16 prints them. Plan leads adapted to
  runs: the `47.0 (49.5) -> 46.9 (49.5)` line did not reproduce (the last two
  Mark-Compact lines of the 48 MiB child have before = after at one decimal); a
  zero-filled `Buffer.alloc(50 MiB)` grows `external` and `arrayBuffers`, not `rss`;
  12 `abort` listeners on an AbortSignal give 0 warnings. Item 9 reports extra live
  `Tracked` as a difference against the count taken before. Answers and interview
  notes for 4.10.16: `examples/4.10/quiz/README-key-notes.md`. No glossary rows.

2026-12-23 (4.10.16): The Answer Key is built by `examples/4.10/build-key.mjs` from
`key-template.md`; its `@@slice@@` directive now searches after the `=== solutions` line
of `exercises-output.txt` (the file lists the six failing starters first, so the old
search would have printed a starter and its failures). No nodejs.org diagnostics guide is
linked in Further reading: this writer did not read them in full (earlier sections read
two and cite them in text). The 134 exit code and the `rss` reason for a zero-filled
`Buffer.alloc` stay flagged as arithmetic and inference. Interview note 1 uses the
4.10.13 correction (`system / JSArrayBufferData`). 4.10.16 owns no glossary term.
Chapter 4.10 status: written, awaiting review.

## 2026-12-23 Chapter 4.10 review fixes (author delegated every decision)

- **Buffer leaks (F-1).** `/debug/memory` now returns `externalRising` (same window test on
  `external`) beside `floorRising`; the order of questions in 4.10.10 and the cheat sheet is
  "does `rss` rise? heap floor or external? snapshot, else report"; if only `rss` moves, stop
  and say what was not measured. One new Lab A test (flat heap, climbing external).
- **Endpoint guards (F-2).** Tests for a token in the URL or any header but Authorization,
  an error log without credentials, no CORS headers, and a serve-diag start-up test. The
  launcher test uses ports chosen by the OS (`freePort()`), not the reserved 3685/3686,
  because tests use port 0 or OS ports. Two launcher-check mutants cannot be killed (the
  schema refuses first) and are listed.
- **Printers (F-5).** The readers return names as found; the printers escape control, format
  and line-separator characters (`show()`, `\uXXXX`) and cut after escaping.
- **`SNAPSHOT_DIR` (F-10).** No default; required when `DIAG_ENABLED`. A predictable path in the
  shared temp folder is a risk, so the operator names a private folder.
- **Leftover evidence (F-7).** Strict pgrep `'^[^ ]*node .*examples/4.10/'` in the five probes
  whose leftovers files are cited or re-run (diagnostics, cpu, gc, reading, clinic); eight older
  probes keep the loose pattern, and their saved files print "no process left".
- **GC guide (F-11).** `probe-gc.sh` fetches the GC-traces guide and prints the mention counts;
  4.10.16 lists both guides read.
- **Exercise 6 (F-9).** The constant-time check is still a source-text check; it now strips
  comments, refuses a token in the URL, and has two more mutants. The text says so.
- **Counts.** Lab A 26 tests, Lab B 17; `npm test` 519, `node --test server/test/` 213. Mutants:
  Lab A 207/193/14, Lab B 254/212/42, exercises 103/99/4. Prose 6,649 words (cap 7,000).

## Chapter 4.11 plan (2026-12-23)

Plan: `course/plans/chapter-4.11.md` (approved automatically, the author's delegation).
Decisions:

1. Section list: 16 sections (why; signals and exit codes; draining one HTTP server; the
   shutdown order, one timeout and a second signal; stopping a cluster; liveness, readiness and
   startup; PID 1, init and zombies; memory in a container; the image and `HEALTHCHECK`;
   orchestrator probes and nested timeouts; lab A; lab B; clinic; exercises; interview and quiz;
   summary and key). **Nine core sections** (the image and the orchestrator are two sections so
   the Kubernetes caveat, YAML parsed and not run, does not leak into the all-run image section).
   Budget **5,900** prose words (Part plan 6,400); answer-key prose **1,400** (hard stop 1,600);
   1,100 under the 7,000 cap for the fix pass (4.9 and 4.10 fix passes added 700 and 660). All
   sixteen sections are generated from templates with 4.10's scripts copied into `examples/4.11/`.
2. **Docker runs.** The Part plan's open question is answered: a private `dockerd` (data root
   `/tmp/dk311/data`, socket `/tmp/dk311/d.sock`, pidfile `/tmp/dk311/d.pid`) started in 4 s,
   cgroup v1, 29.9.3; `--init`, `docker stop`, `HEALTHCHECK`, `--memory` OOM kill (137), an image
   build and a container run of the lab server all worked (probe table D1 to D17 in the plan).
   Each Docker-dependent writer re-probes first and says "not run" for what cannot start; a probe
   starts the daemon only if none answers and stops **only the pid it started**. The sandbox's
   TLS interception still needs 3.11.3's `acme-node-ca` base for `npm ci` inside a build.
3. **Kubernetes cannot be verified here** (kubernetes.io, docs.docker.com, man7.org and
   github.com answer 403): the probe YAML is shown, **parsed for syntax** (`yq`, PyYAML 6.0.3),
   **not run and not schema-checked**; its field names are flagged "recalled, verify at the page"
   in a `::: version` callout and the key's not-verified list; no kubernetes.io, docs.docker.com or
   man7.org link is used.
4. **Deviations from the Part plan's lab row**: no edit of `http-server.mts`, `serve.mts`,
   `worker-main.mts`, `cluster-main.mts` or `serve-diag.mts` (printed in closed sections 4.7.11,
   4.8.12, 4.9.12, 4.10.11; each says "no shutdown handling: see Chapter 4.11"); new
   `src/shutdown/shutdown.mts`, `src/shutdown/shutdown-config.mts` (a second zod schema, as 4.10's
   `loadDiagConfig`, because `config.test.mts` `deepEqual`s the whole `loadConfig` result),
   `src/http/drain.mts`, `src/http/probes.mts` (`withProbes` wraps the server's `'request'`
   listeners; the 4.7.11 `/health` stays as printed), `src/app/start-app.mts` (a **third copy** of
   the wiring: `startWorker` returns nothing, so the server handle is lost; named cost),
   `src/cluster/cluster-stop.mts` (beside `runPrimary`, which already returns `stop`),
   `bin/serve-prod.mts` (one entry point: one process, or a cluster when `WORKERS` is set),
   `server/Dockerfile`, `server/Dockerfile.dockerignore`, `server/deploy/pod.yaml`.
5. **One shutdown path** serves a lone process, a cluster worker and `docker stop`; the primary
   stops the restart policy first and then forwards SIGTERM to workers (to be confirmed by the
   4.11.5 run against `worker.disconnect()`; if `disconnect()` loses fewer requests the design
   changes, the tests do not). **One deadline for the whole shutdown**, one `AbortSignal`; the
   readiness grace is a separate step before it; the nested-timeouts rule (grace period greater
   than `preStop` plus `READINESS_GRACE_MS` plus `SHUTDOWN_TIMEOUT_MS` plus a margin) is a test
   that reads the YAML and the config defaults.
6. **Exit codes**: 0 clean, 1 failed or forced, 2 configuration (4.8.10's convention); 143 and
   137 are what a shell, a supervisor or `docker inspect` reports, not what the service chooses.
   Next.js's `process.exit(143)` after draining (read in `start-server.js`, `next` 16.4.6, not
   run) is shown as the alternative and explains 3.11.3's 0.2 s and 143.
7. **A liveness route never calls a dependency; the diagnostics endpoint is never a probe**
   (4.10's consequence). `HEALTHCHECK` probes `/livez`; readiness belongs to the orchestrator.
8. The image's heap flag is `--max-old-space-size-percentage=75` **as a measured example**; the
   book teaches the arithmetic, the per-process multiplication in a cluster (to be run) and
   "measure". 4.10's "+96 MiB" is that machine's: in containers the run showed +6 and +12 MiB
   (observed, not explained).
9. Docs against run, printed both ways: `constrainedMemory()` "0 if no constraint" against about
   2^64 in a no-limit container; "available system memory" against the percentage taken from the
   container limit; 4.10.2's exit 134 for a V8 heap OOM against 139 in a container (a lead).
10. Obligations: 23 promises of closed chapters (58 "Chapter 4.11" hits in 1.9, 3.11, 4.1 to
    4.10) are listed in the plan with the paying section; closed sections are not edited; the
    Part plan's "Graceful shutdown and `next start`" item is decided: read once, not re-run.
11. Test counts: baseline **519 and 213** (re-run 2026-12-23, git clean). Lab A 21 tests
    (**540 and 234**), Lab B 16 (**556 and 250**). **Targets, not results**: no lab file was
    written in the plan; the writers report the real counts.
12. Mutants: about **225** across the labs (Lab A about 125, Lab B about 100) plus about 100 for
    the exercises; the 4.10 lessons are binding: mutants generated by operator class, every
    survivor listed with file, line, operator and reason, none predicted as "few", each survivor
    reviewed, two identical runs, `hung` counted separately.
13. Ports: **3689 to 3692 reserved** (all answered `000` to `curl`, as did 3671 and 3672): 3689 Lab
    A demo, 3690 Lab B local wiring check, 3691 the container demo's published port, 3692 the
    cluster demo; every other server listens on port 0.
14. Glossary: **21 rows planned** (20 if `probe routes` merges into `readiness probe`); no
    existing row is edited; `draining` says in its first clause that the stream event `'drain'`
    (4.4.4) is a different thing.

## 2026-12-23: Section 4.11.1 (why this matters, objectives, prerequisites)

1. **Machinery**: `examples/4.11/{build-section,build-key,check-blocks,samples}.mjs` copied from
   4.10 with the chapter number and the plan's 15 file names; both builders skip while their
   template is missing (`build-key.mjs` printed `skipped` instead of failing, so the gate
   `build-key.mjs --check` passes until 4.11.16). Directives unchanged (`@@generated@@`,
   `@@code`, `@@text`, `@@part`, `@@lines`, `@@excerpt`, `@@slice`, `@@evidence@@`).
2. **Word budget**: the 150-word target includes the heading, the chapter title and the
   version box, so the box names Node.js, Docker, the image with its digest, TypeScript,
   `@types/node` and cgroup v1 and nothing more; the 4.11.1 section has no forward-reference
   sentence (the plan names none for it). Terms used there are cross-referenced, not defined.
3. **Docs probe fix**: 4.10's `probe-docs.sh` walk takes the first entry of a name; for
   `server.close` that is the `'close'` event (added v0.1.4), not the method (added v0.1.90,
   changed v19.0.0). 4.11's script prefers a non-event entry. Closed 4.10 files unchanged; no
   a 4.10 entry shared such a name was not re-checked.
4. **Docker re-probe**: the daemon started by hand in the plan's session did not exist now;
   `probe-versions.sh` starts it with `nohup ... &` (no `setsid`), stops it by the pid in its
   pidfile and removes the pidfile and socket; the data root `/tmp/dk311/data` is reused, not
   removed. Later Docker sections re-probe first and say "not run" if it cannot start.
5. **Glossary**: no row owned by this section (the 21 planned rows start at 4.11.2).

## 2026-12-23: Section 4.11.2 (signals and exit codes)

1. **Plan facts re-run**: all of fact 1 and L1, L2 (exit 0 after a handler; the Next.js 143
   stays 4.11.9's read), L3 (`getStore()` is `undefined` in the listener) reproduced. New
   from the runs: the `exit` event is printed after a handler that clears the timer and not
   after a default SIGTERM, SIGINT or SIGKILL, nor after a listener that re-raises.
2. **Re-raise**: a listener that cleans up and then `process.kill(process.pid, "SIGTERM")`
   (the listener was `once`, so the default is back) ends as `code null, signal SIGTERM`; the
   shell number (143) was not run through bash for it.
3. **Not run**: Windows, `SIGHUP`, `--process-timeout` (124 is the docs' own example text),
   an empty loop exiting before the listener, a listener registered inside a request.
4. **Glossary** rows added: signal exit code (143, 137); signal handling (SIGTERM, SIGINT)
   (2 of the 21 planned rows; 19 to go).

## 2026-12-23: Section 4.11.3 (Draining one HTTP server)

1. `examples/4.11/drain-http.mts` holds a standalone `drain(server, graceMs)` (close,
   `closeIdleConnections()` every 25 ms, `closeAllConnections()` at the deadline); the
   library `src/http/drain.mts` stays with Lab A (4.11.11). Elapsed times go to stderr
   and are saved as samples (`drain-http-samples*.txt`; ranges `cleanMs`, `forcedMs`).
2. Differs from plan: the keep-alive `Connection: close` example
   (`drain-connection-close.mts`), the request on a reused socket after `close()` (L4),
   and the streaming export torn down (L5, `pipeline`) were not run (word budget); named
   "not run" in the section. Plain `close()` with a response that ends later left the
   callback uncalled for 1,000 ms (that is the late-idle trap); the cause is an
   inference. L6 (callback after the last response) is shown by the `drain()` case.
3. **Glossary**: `draining` added (3 of the 21 planned rows; 18 to go).

## 2026-12-23: Section 4.11.4 (Shutdown order, one timeout, second signal)

1. `examples/4.11/shutdown-order.mts` holds a standalone cut coordinator (steps in order,
   one timeout, an `AbortSignal`, a second signal run in a child sent SIGTERM twice);
   the library coordinator stays with Lab A (4.11.11). The "injected clock" of the plan
   is an injected timeout (150 ms), not a fake clock. `shutdown-lines-lost.mts` is a
   two-line shape (a sink 20 ms late), not 4.8.9's 20,000-line measurement.
2. Differs from plan: the step list is taught in prose, not run against the real
   `FileStore`; the `Timeout` in the "still active" line is a stand-in for a kept-alive
   socket (the run holds an interval). The cause of the lost lines is a fit, not proved.
3. **Glossary**: `graceful shutdown`, `shutdown order`, `shutdown timeout` added.

## 2026-12-23 Section 4.11.5 (cluster stop)

1. **Open question 2 decided by run: a tie.** With a 300 ms upload in flight, SIGTERM to
   each worker (restart policy stopped first, worker closes its server and exits from the
   `close` callback) and `worker.disconnect()` both lost no request (upload 200 both,
   exit code 0, stop about 420 ms). SIGTERM is kept for the plan's reason (one shutdown
   path for a lone process, a worker and `docker stop`); `cluster-stop.mts` in Lab B
   (4.11.12) follows the plan, the tests do not change. `disconnect()` sets
   `exitedAfterDisconnect` true, so a policy that honours the flag needs no stop; with
   SIGTERM it is false and the policy must be stopped first (`no-stop` run: `forks 4`).
2. Differs from plan: one example file `cluster-stop.mts` (four primaries) replaces
   `cluster-stop.mts` plus `cluster-disconnect.mts`; the 4.9.12 `serve-cluster.mts` is not
   re-run: the `naive` primary reproduces its observation (no worker left; inference).
3. No glossary rows: the plan assigns 4.11.5 no term.

## 2026-12-23 Section 4.11.6 (probes)

1. Differs from plan: the plan's single `probe-states.mts` and `probe-dependency-trap.mts`
   are kept as two standalone files; the supervisor of the trap is a stub in the driver,
   with the child a re-spawn of the same file (`server <mode>`), killed by pid.
2. `/startupz` is shown in `probe-states.mts` (503 while starting, 200 after) because the
   section needs a startup example; the library `withProbes` (Lab A, 4.11.11) still
   decides whether it keeps a third route or reuses `/livez` (plan note).
3. The `/livez` here answers 200 in every phase and `/readyz` carries `reasons` while not
   ready (the plan's shape); no Acme file touched.
4. Kubernetes statements (startup holds the other two probes off) are recalled, not run;
   no field names or defaults stated.

## 2026-12-23 Section 4.11.7 (PID 1, init processes, zombies)

1. One script, `examples/4.11/pid1-app.mts`, is bind-mounted read-only into
   `node:26.14.0-bookworm-slim`; `pid1.sh` starts a private dockerd only if none answers and
   stops it by the pid in its own pidfile. Stop times are samples (stderr files).
2. New finding against the plan: a shell-form command (`/bin/sh -c "node app handler"`)
   made the shell PID 1, and `docker stop -t 5` ended it with 137 after the deadline; the
   handler never ran. Cause not run. D2 (handler with `--init`) was not re-run.
3. Causes (the kernel's no-default-action for PID 1, Node.js not reaping) are stated as
   inference, not run; `man 7 signal` named for verification. tini named only.

## 2026-12-23 Section 4.11.8 (heap flag vs container limit, the OOM kill)

1. `examples/4.11/memory-app.mts` (modes limits, heap, cluster) is bind-mounted read-only
   into `node:26.14.0-bookworm-slim` by `container-memory.sh` (private dockerd started by
   hand only if none answers, stopped by the pid in its own pidfile; strict pgrep for
   dockerd and containerd found none; 0 containers left). Two runs identical after
   replacing the no-limit `available` figure (host free memory) with `<host free>`.
   Docs sentences from `probe-memory-docs.sh` (v26.x JSON, two identical runs).
2. Results against the plan: D13 confirmed (flag 64 below a 128m limit: V8 FATAL, exit
   139, `OOMKilled false`, three container runs; the host exited 134 in three runs; the
   cause of 139 against 134 is not run). D12 confirmed (flag 1024: exit 137,
   `OOMKilled true`, 0 FATAL lines). D7 confirmed: `constrainedMemory()` printed
   18446744073709552000 with no limit; docs say `0`; both printed, no side picked.
   Differs: D6 `availableMemory()` was 234 MiB at 256m (plan 244); the default
   `heap_size_limit` at 256m was 262 MiB, above the limit (plan: "about half" held only at
   512m and 1g: 268, 536). Increments here: flag 128 -> 134, 75% -> 198 (192 + 6), so 4.10's
   "+96 MiB" is that machine's and 4.11 does not generalise. `os.totalmem()` printed the
   host's 16087 MiB in every container (plan lead L24 confirmed). Cluster: each of two
   workers printed the percentage flag in `execArgv` and `heap_size_limit` 198 MiB.
3. Not run: D11 (`Buffer` grower), D9 (host percentage), flag 384, `--memory-swap` beyond
   keeping it equal to the limit, `--max-semi-space-size`, cgroup v2, Kubernetes. Docs:
   `--max-old-space-size-percentage` has no `added` version; both it and
   `--max-old-space-size` are in the `NODE_OPTIONS` allow-list; the docs' libuv links
   (blocked) were not read. Forward references in 1.9.2, 4.1.3, 4.2.8, 4.10.2 and 4.10.9
   are consistent with this section; none needs correcting.

2026-12-23 (Section 4.11.9, The image and HEALTHCHECK)

1. Standalone teaching files, no acme-orders edit: `examples/4.11/image/` (Dockerfile,
   `health-app.mts`, `check.mts`) built as `acme-health` by `healthcheck.sh` (private
   dockerd by hand, stopped by its pidfile pid; strict pgrep found none; 0 containers;
   the image removed; base images kept). Lab B's `server/Dockerfile` and `deploy/pod.yaml`
   stay with 4.11.12. The check is a file (`check.mts`) so the Dockerfile fits 90 columns.
2. Results against the plan: D14 confirmed in shape (`starting`, `healthy` with streak 0
   and 1, then `unhealthy` from streak 2; `State.Status` `running`, 0 restarts). The 4 s
   failure point is this section's own app, not the plan's server. D16's 10 s default
   re-run on this section's app: 10.2 s, exit 137 without a handler; 0.15 s, exit 0 with
   one. D15 (server image 7 s, 384 MB, `acme-node-ca`) not re-run: the teaching image has
   no `npm ci`, so no CA image was needed; it belongs to 4.11.12. No `curl` in the slim
   image (`which curl` exit 1). Next.js: `start-server.js` 16.4.6 read, not run; quoted
   only the `process.on('SIGTERM', cleanup)`, `server.close()` and `process.exit(143)`
   (it also exits 130 for SIGINT and skips the handlers when `NEXT_MANUAL_SIG_HANDLE`
   is set; not quoted for length).
3. `.dockerignore` per-file form (`Dockerfile.dockerignore`) not taught here (word
   budget); 4.11.12 verifies it by the build. Dropped for 250 words: the `/readyz`
   comparison is one clause, "root user" mistake dropped (`USER node` is shown).

2026-12-23 (Section 4.11.10, Kubernetes probe fields and nested timeouts)

1. Standalone `examples/4.11/pod-probes.yaml` (not `acme-orders/server/deploy/pod.yaml`,
   which stays with 4.11.12). Parsed with `yq` (python wrapper: prints strings quoted
   unless `-r`) and PyYAML 6.0.3; syntax only. `preStop` uses the `exec` `sleep` form
   (recalled as the long-standing one). All field names recalled, none verified.
2. Plan wording corrected: the plan said the proxy's idle timeout must be longer than the
   server's `keepAliveTimeout`. The widely cited rule is the reverse: the server's
   `keepAliveTimeout` must exceed the proxy's idle timeout, or the server closes a
   connection the proxy still reuses. Written that way, as a known rule, not run.
3. `SHUTDOWN_TIMEOUT_MS` (10 000) and `READINESS_GRACE_MS` (5 000, the plan's
   "Kubernetes-style" value; the default would be 0) are Lab A's planned values, not code
   yet; the 8 s longest request is an assumption. The script takes the grace and preStop
   numbers from the YAML via `yq`; Lab B's test is what ties YAML to real config.
4. No Docker demo: the plan's entry has none (4.11.7 ran `docker stop -t`).

2026-12-23 (Section 4.11.11, Guided lab A: the shutdown coordinator, the drain and the probes)

1. Config defaults: `SHUTDOWN_TIMEOUT_MS` 10 000 (1 to 600 000) and `READINESS_GRACE_MS`
   5 000 (0 to 120 000), the two inputs 4.11.10's `nested-timeouts.mts` used. The chapter
   plan's default for the grace was 0 ("Kubernetes-style setups set 5 000"); 5 000 was
   chosen so that the printed defaults and 4.11.10's arithmetic agree. Consequence
   (tested): a short `SHUTDOWN_TIMEOUT_MS` alone (3 000) is refused naming
   `READINESS_GRACE_MS`, because the default grace no longer fits under it. The deadline
   covers the grace step (4.11.4: one clock), so 4.11.10's sum rule is conservative.
2. The rule grace < timeout is checked after the zod parse, not with `.refine()`: zod
   4.6.7 ran the refine after a field had failed and added a second, wrong variable name
   (examples/4.11/zod-refine-order.mts, two runs identical). Deviation from the plan's
   "refine".
3. API differences from the plan, none breaking: `drainServer` has no `now?` (the
   coordinator times steps itself) and takes a `Drainable` (a `Pick` of `Server`) so a
   stub can test a failing `close`; `createHealth({ checkTimeoutMs })` replaces the
   clock argument (a hanging readiness check must not hang the probe; default 1 s);
   `createShutdown` adds `now?`; the timer is `{ unref, clear }`. `/startupz` is dropped:
   4.11.10's YAML startup probe reuses `/livez`. HEAD answers send the GET body to
   `res.end` and rely on Node sending none (a test shows it; an earlier explicit HEAD
   branch was an equivalent mutant and was removed).
4. Tests: 26 against the plan's 21 (config 3, drain 8, probes 6, coordinator 6, spawn 3);
   `npm test` 545 (plan 540), `node --test server/test/` 239 (plan 234). Extra tests came
   from unsaved exploratory mutant runs whose survivors were real gaps: a drain forced
   by both the signal and the timer; an abort after the drain finished (the listener was
   left on the signal); the HEAD `content-length`; the 405 body; a `Timeout` left behind
   by a passing check; a request target `new URL` refuses (`//[`) reaching the order
   server's 400 (a removed `try` would crash the wrapper: no operator class deletes a
   `try`, so this one is by reading, then checked once by hand); `/readyz` 200 before the
   signal (the fake timer also stopped firing after `clear()`, as a real one does).
5. The fixture `graceful-fixture.mts` reads `PORT` (default 0); only the demo sets it
   (3689). Fixture steps: not ready (+ grace), drain, store; Lab B's `startApp` is the
   real wiring. README: one line naming the Lab A modules and the two variables (the
   plan's line names `serve-prod.mts`, Lab B's; Lab B extends this line).
6. Mutants: `examples/4.11/mutate.mjs` lexes the five files and emits 256 candidates by
   operator class (relational, equality, logical, assignment, optional chain, negation,
   boolean, await, number +-1, string, condition true/false, return, statement
   deleted, statements swapped); 39 skipped (21 in a type position, 18 do not parse),
   217 run one at a time in a scratch copy; the module's test file first, the spawn
   tests only for survivors; 20 s limit per run (plan: 60) so 34 hung runs stay
   affordable; two full runs had identical verdicts. 19 survivors, each with a reason
   (`lab-a-mutant-reasons.tsv`; the report prints NO REASON GIVEN for a missing one).
   Known limit: the generator has no operator that deletes a `try` or a whole block.
7. Equivalent or constant survivors kept, not "fixed": `closeIdleConnections()` after
   `close()` (the docs say `close()` already closes idle connections), REAP_MS 25 +-1,
   the 1 s default check budget +-1, `Promise<false>` (a type argument the generator
   mutates inside a function body), two `""` initial values, `{ once: true }`.
8. Open for Lab B and the chapter review: a stuck step that holds nothing alive lets the
   process end without `exit` being called (the deadline timer is `unref`'d, as the plan
   says); `startApp` should keep a ref'd handle during shutdown or call `exit` itself.

2026-12-23 (Section 4.11.12, Guided lab B: the entry point, the cluster stop and the container)

1. Files: `server/src/app/start-app.mts`, `server/src/cluster/cluster-stop.mts`,
   `server/bin/serve-prod.mts`, `server/Dockerfile`, `server/Dockerfile.dockerignore`,
   `server/deploy/pod.yaml`, five test files and the fixture `test/fixtures/stuck-app.mts`.
   No earlier file is edited (the "no shutdown handling: see Chapter 4.11" comments in the
   four launchers stay as printed). Only additive edits to tools: `mutate.mjs` reads
   `MUTATE_FILES` (default: Lab A's five files, so Lab A's probe is unchanged),
   `check-blocks.mjs` treats a `text` block that opens with `# file:` as code (the ignore
   file), `samples.mjs` has three new ranges.
2. Tests: 21 against the plan's 16 (start-app 5, cluster-stop 4, serve-prod 5, container
   files 7); `npm test` 566 (545 + 21; the brief's 561 counted 16), `node --test
   server/test/` 260 (239 + 21). Extra tests came from mutant survivors that an untested
   input exposed: a forced worker makes the primary exit 1; a crash at start exits 1 and
   is logged; a cluster with `DIAG_ENABLED` starts no endpoint; one port in Dockerfile and
   pod; liveness and readiness paths in the pod; `chown` before `USER`.
3. `startApp` differs from the plan: options `exit`, `sink`, `port` (`PORT` starts at 1, so
   a unit test passes 0; spawn tests use a free port), `diag`, `signals`, `extraSteps`
   (run after the store, before the flush: the stuck-step test needs a last step),
   `setSampleTimer`, `startLoop` (so a test sees the sampler and the loop probe stopped);
   it returns also `diagPort` and `store`. One `ConfigError` names the bad variables of all
   three schemas and `HOST`. `HOST` (not in the closed `config.mts`) is read by `startApp`,
   default `127.0.0.1`, checked with `net.isIP`; the image sets `0.0.0.0`. Reason: a first,
   unsaved demo run showed a server on loopback unreachable through `-p`
   (connection reset); the fix is in the image, the default stays loopback.
4. The open item of Lab A (decisions of 4.11.11, point 8): the coordinator's deadline timer
   is `unref`'d, so `startApp` keeps a ref'd `setInterval` from the first step until its
   `exit` wrapper runs. Tested by a spawned fixture whose last step never ends and holds
   nothing (exit 1 after the deadline); the mutant without the interval is killed.
5. `signals: true` installs the listeners before the "listening" line. An unsaved run of
   the stuck-step test under 8 CPU burners ended with `null !== 1`: the parent read the
   line and signalled before the child had run the next statement, and SIGTERM with no
   listener ends a process by default. After the fix, 12 unsaved runs of four files under
   burners and the saved ten idle and ten loaded runs passed. The same window exists in
   any program that announces readiness before installing its handlers.
6. `stopCluster` returns `{ exited, failed, killed }` (plan: `exited`, `killed`; `failed`
   counts exit codes other than 0). It resolves right after the `SIGKILL` calls. In
   `serve-prod.mts` the primary is a second `createShutdown` with the one step "workers";
   its `stopCluster` deadline is `SHUTDOWN_TIMEOUT_MS` + 1 s and its coordinator's + 2 s.
   With equal deadlines an unsaved manual run showed the primary's `SIGKILL` racing the
   worker's own forced exit (`killed: 1`); with the slack the worker exits 1 by itself
   (tested). Workers start no diagnostics endpoint (the port would be bound by all).
7. Container: `ARG DIGEST` is split from `ARG BASE_IMAGE` (a 90-column limit); the sandbox
   builds with `--build-arg BASE_IMAGE=acme-node-ca` (3.11.3's trick), and the ARG lines
   alone were built with the tag-and-digest reference (`node -v` printed v26.14.0). The
   exec-form `HEALTHCHECK` reads `PORT` from the environment and continues over lines.
   Build context: a scratch copy of `package*.json`, `src` and `server` (what
   `docker build -f server/Dockerfile .` sends). `Dockerfile.dockerignore` is honoured:
   0 test files in the image, 29 without the file. Heap limit 198 MiB at `--memory 256m`
   with the percentage flag (one measurement, an example). Docker 29.9.3, cgroup v1 on
   every container number; the demo was run twice, identical; the stop times are samples
   (`lab-b-demo-samples*.txt`). Kubernetes YAML: parsed with `yq` and PyYAML (syntax),
   field names recalled; verify at "Configure Liveness, Readiness and Startup Probes" and
   "Pod Lifecycle". The private daemon was started by the script and stopped by its pid;
   strict `pgrep -x dockerd` and `pgrep -f containerd` printed nothing; 0 containers;
   base images kept.
8. Mutants: 119 listed (35 generated, every sixth candidate of `mutate.mjs` on the three
   code files, plus 84 hand-written in `lab-b-manual-mutants.mjs`: steps, timers, exit
   codes, and lines of the Dockerfile, the ignore file and the pod); 4 skipped, 115 run
   one at a time in a scratch copy: 83 killed by the module's tests, 1 only by the spawn
   tests, 14 hung (all ended by `timeout` with exit 124; none needed the `-k` kill; one
   left a fixture child, killed by pid), 17 survived, each with a reason in
   `lab-b-mutant-reasons.tsv`; two runs identical; real tree unchanged (hash and git diff
   check). A first run had 25 survivors; eight changes followed (`chown` before `USER`, `COPY`
   of `node_modules`, two ignore entries, one port across Dockerfile and pod, the
   worker-killed log line, an exit event of a worker nobody stopped, a cluster with
   diagnostics enabled, an injectable loop probe). The mutant that moved `cluster.on` was a bad
   mutant (equivalent) and was rewritten before the final runs. Survivors that are gaps,
   not equivalents: the stop deadline twice as long (no test asserts a duration), the
   pod's memory limit, constants of `HEALTHCHECK` and the probes (not pinned on purpose).
9. Glossary: `cluster stop (stopCluster)` as planned, plus `Dockerfile.dockerignore`.
    README: Lab A's line extended (names `serve-prod.mts`, `HOST`, the exit codes, the
    two container files). No `start:prod` script (a one-line command in the README
    suffices). Prose 363 words (target 370).

## 2026-12-23 Section 4.11.13 (clinic)

- Cases 1 to 3 reuse saved Docker and probe runs; only case 4 is a new run. The plan's
  case 4 ("a health check that triggers a snapshot") became `clinic-probe-stall.mts`:
  a probe timeout of 500 ms gave a streak of 3 in one run and not in the next, so 200 ms
  (streak 6-7) was pinned. The checklist table has two rows (word budget); no glossary
  terms are owned by this section.

## 2026-12-23 Section 4.11.14 (exercises)

- Six exercises in `examples/4.11/exercises/ex-*` (checks `check-*.mjs`, shared
  `harness.mjs`, `run-all.sh`), solutions in `examples/4.11/solutions/ex-*`; the saved
  `exercises-output.txt` has the `=== solutions` area that `build-key.mjs` slices (names
  `exit`, `readyz`, `budget`, `heap`, `steps`, `drainz`). The plan's exercise 5 became
  two files (`per-step.mts`, `overrun-test.mts`) driven by a given fake clock
  (`ex-steps/clock.mts`), so no check waits or depends on speed; `runGlobal` (one budget
  for all steps) lives in the check as the reference the learner's test must tell apart.
  The solutions of `ex-steps` import the types and `fakeClock` from the exercises folder
  (one copy, no drift). The `/readyz` body follows 4.11.6 (`ok`/`unavailable`), not Lab A's
  `ready`/`not ready`. No port in 3696 to 3699 was needed (port 0, loopback).
- `budget` has no fourth parameter: the 5 000 ms margin is a constant. Largest whole value
  strictly below the room is `ceil(x) - 1`, not `floor(x - 1)`; the first probe showed the
  latter wrong for a fractional readiness (a bug in the first solution, fixed with a test).
- Mutants: 53 generated (every third candidate of `mutate.mjs` with MUTATE_FILES) and 35
  hand-written (`manual-mutants.mjs`); 82 ran. 10 survive, all disclosed in the saved
  output with reasons; `os.constants.signals` has a null prototype (printed by the probe),
  so `Object.hasOwn` is not needed in Node.js 26.14.0 and the survivor is equivalent.
- Docs read 2026-12-23 (`nodejs.org/docs/latest-v26.x/api/` `.json`): `os` (signal
  constants table) and `net` (`server.getConnections(callback)`, added v0.9.7).
- Glossary: no term owned by this section.

## 2026-12-23: Section 4.11.15 (quiz)

- Plan named `quiz/README-key-notes.md`; the key notes are `examples/4.11/quiz-answers.md`
  (request of the orchestrator). Three run items (`quiz/quiz.mts`), six answered from
  saved outputs of 4.11.2-4.11.6 and 4.11.10; Docker facts are interview notes only.
- Glossary: no term owned by this section.

## 2026-12-23: Section 4.11.16 (summary and answer key)

- Built from saved files only; no new run, no Docker. Notes' ranges come from
  `samples.mjs` (`{{name:to}}`).
- Further reading links only the five nodejs.org pages read as JSON (process, http,
  cluster, cli, os) and two MDN pages (503, Connection) whose title and status were
  fetched for this section. `child_process` (promised by obligation O21) and `net` are
  named without a link: they were not read for this chapter. Kubernetes and Docker pages
  are named as recalled, with no link (blocked hosts).
- Quiz item 3's answer states that the quiz file adds a 5 s readiness wait and a 5 s
  margin to the 5 s `preStop` and 10 s shutdown that the question names.
- Cheat sheet figures are saved lines or arithmetic (143, 130, 137 from the quiz output;
  15, 2, 9 are 143, 130, 137 less 128).
- Glossary: all 21 planned 4.11 rows exist; no row owned by this section; none added.
- Chapter total 5,817 prose words (cap 7,000).


## 2026-12-23: Chapter 4.11 review fixes

The author delegated every "Needs author decision" item; the reviewer's recommendation
was taken on all seven. No finding was declined. Generated sections were changed only
through `examples/4.11/templates/` and `key-template.md`.

- F-1, option (a): the nesting rule is `grace > preStop + SHUTDOWN_TIMEOUT_MS + margin`;
  the readiness wait is the first shutdown step and is spent inside the timeout, so it is
  not added. `budget(graceSeconds, preStopSeconds)` lost its `readinessMs` argument (the
  check says a third argument changes nothing), the quiz item names all four numbers and
  its answer is the equality case ("20,000 is not above 20,000"), and the pod test no
  longer adds `READINESS_GRACE_MS`. This supersedes the "conservative sum" remark of the
  4.11.11 entry (item 1).
- F-2: `close-reuse.mts` runs the reason for `Connection: close` (a kept-alive client's
  next request is answered by a "closed" server without the header, refused with it).
- F-3: `DEFAULT_CHECK_MS` is exported and pinned to a band (500 to 3 000 ms) with a
  mock-timer test of the default; a container-files test pins the heap percentage to
  `0 < n < 100`, not to 75. Lab A 27 tests (was 26), Lab B 23 (was 21), `npm test` 569
  (was 566), `node --test server/test/` 263 (was 260). Three Lab B assertions were added to
  existing tests (the `order stored` log line, HOST wrong alone, the reason name
  `data directory`), which kill three survivors without changing a count.
- F-4: every generated candidate is run (Lab B 213 plus 84 by hand; the exercises 146 plus
  35); the report prints survivors grouped by reason. Exercise `budget`'s hand-written
  `ceil` mutant became "strictly below" because the solution no longer needs `Math.ceil`
  (its inputs are whole milliseconds after `Math.round`).
- F-5: two clinic cases added to 4.11.13 (a handler that never exits, with a saved run;
  restarting workers during shutdown, quoting the `no-stop` run); the one-sentence
  "common mistake" lines point at saved runs.
- F-6: the stand-in primary of `cluster-stop.mts` reads `worker.exitedAfterDisconnect` as
  the real policy does; a fifth kind, `disconnect-on`, leaves the policy on and forks none.
- F-7: `once-twice.mts` ran two `process.once("SIGTERM")` listeners: both run on the first
  signal and the second signal finds none, so the child dies by the signal (code null).
- F-11: `startApp` registers one readiness check (the data directory is writable) with a
  test; 4.11.6 says what liveness may check (event-loop lag, a wedged flag). F-12: the
  lab has no `/startupz`; it binds its port last, and 4.11.10 says so.
- F-13: both waits are kept; 4.11.10 says what each is and gives the arithmetic (readiness
  probe 5 s x 2 failures = 10 s against a 5 s wait). F-14: `emptyDir` is a placeholder
  (Part 06); lower the heap percentage when `WORKERS` is above 1.
- F-19: two saved runs are quoted as "A and B" (`samples.mjs`), and 4.11.1 says so once.
- F-22: every probe script that writes saved outputs says so in its header.
- Glossary: rows `pod (Kubernetes)`, `preStop (Kubernetes)` and `pid namespace` added
  (25 rows for Chapter 4.11); the termination grace period, OOM kill, startup probe,
  readiness probe, probe routes, HEALTHCHECK and Kubernetes probe fields rows corrected.
- No closed chapter (4.1 to 4.10) was edited.

## 2026-12-23: Part 04 final review fixes (reviews/part-04.md, Resolution)

Author delegation applied to the three decision items; the other findings were
meaning-preserving fixes. Part 04 is complete.

- M-1 (decided): the nesting rule is corrected on the request side. The readiness wait is
  the first step of shutdown and is spent inside `SHUTDOWN_TIMEOUT_MS` (so it is not added
  to the grace period, as before), which leaves the drain `SHUTDOWN_TIMEOUT_MS -
  READINESS_GRACE_MS`; the longest request promised must fit that (4 s of the 5 s the
  defaults leave), not the whole timeout. `nested-timeouts.mts` now checks the drain and
  assumes a 4 s request; `probe-orchestrator.sh` re-run twice, identical, outputs replaced;
  4.11.10 and 4.11.16 rebuilt from template and key-template (never edited by hand), the
  glossary nesting row and the key's item 10 and checklist line corrected. Lab defaults (10 s,
  5 s), pod.yaml, tests and every saved lab run are unchanged. Exercise 3 (`budget`) states
  only the grace-period side ("the readiness wait is not subtracted"), which stays true; its
  solution, check and mutants did not change, so the mutant probe was not re-run. Quiz item 3
  has the same grace-side arithmetic and is unchanged. Words: 4.11.10 +8, 4.11.16 net +1
  (the hedge "the check is arithmetic only" was cut; "no cluster ran" stays).
- m-1: 4.5.16:33 now sends `child_process` to Chapter 4.9 (its owner), a factual
  regression only; same word count; closed chapter 4.5 otherwise untouched.
- m-2: progress.md Part 04 block: status, Part review line, Next: Part 05 planning.
- m-3: acme-orders/README.md and GUIDE.md describe `npm test` and `npm run typecheck` with
  `server/`; GUIDE lists the Part 04 run commands (`serve-cluster`, `serve-diag`,
  `serve-prod`, `load.mts`, the Dockerfile build and pod.yaml).
- m-4: version boxes use one wording, "(v26.15.1 current)": added to 4.9, 4.10 and 4.11
  (verified against the Node row of course/versions.md, which records v26.15.1 and the
  kept pin) and shortened in 4.1-4.6 (from "is current; the pin is kept" and "current; pin
  kept"), so no closed chapter gained words. 4.9 gained 2 words in the box and lost 3
  ("at 3 a.m.") in its first section; the Part 04 chapters' totals only fell or stayed.
- m-5: this entry is the Part-level decision record.
- m-6 (decided): course/plans/part-04.md section 6 has an "As built (2026-12-23)" paragraph
  naming the five deviations (4.9 twice, 4.10, 4.11 twice).
- m-7 (decided): the generators and the "Generated by build-section.mjs" marker stay;
  course/style-guide.md section 6 and the CLAUDE.md file map each say it in one sentence
  (edit the template, never the book file).
- N-1: the `correlation id (request id)` row no longer repeats the `^[\w.-]{1,64}$` rule;
  it points to `request id at the edge` (4.7.11), which points back to 4.8.6 for the log
  side. No book prose changed (4.7 has 19 words of room and none was used).
- N-2: `compaction (log)` now points to 4.5.11 (the only section with the word);
  `torn tail` became `torn last line (torn tail)` at 4.5.12 (the phrase the section uses).
- N-3: fifteen Part 04 glossary rows moved to their alphabetical place (the glossary
  header says sorted; check-book.mjs does not enforce it). About 60 remaining neighbours
  look out of order only through punctuation, space and backtick sort keys (for example
  "async params" before `AsyncLocalStorage`) or belong to Parts 01-03 rows; they were left
  alone. Convention if someone sorts the rest: ignore backticks, compare letters and digits
  only, a leading `--` flag first.
- N-4: noted only: 4.1, 4.2, 4.3, 4.7, 4.8 and 4.9 sit within 30 words of the 7,000 cap
  and 4.11.16 at its ceiling; later fixes must cut what they add.
- N-5: `examples/4.5/fd-baseline.mts` prints the next descriptor number, which depends on
  how many descriptors the launching process passes on (20 in the saved run, 21 in the
  review's session, both with the same listing logic). 4.5.3 prints 20 as the saved run;
  the book was not changed (no word room); a re-run may print another number and that is
  not a regression.

## 2026-12-29: Part 05 plan (Express & NestJS; approved automatically by standing delegation)

Plan: course/plans/part-05.md (Status: approved, automatic, 2026-12-29). The author's
standing instruction ("approve chapter plans automatically") applies; every open question
was decided by the planner's recommendation and is logged here. Part 04 is merged to
main; the branch is `claude/part-05`.

- D1 (structure): two new directories inside the existing `acme-orders` package,
  `api-express/` (5.1-5.2) and `api-nest/` (5.3-5.10), each with its own `tsconfig.json`
  and no own `package.json`; a third, `api-contract/`, holds the shared behaviour suite
  that the Part 04 server, the Express app and the Nest app all run. Dependencies go in
  `acme-orders/package.json` at the chapter that first runs them (not `web-next`-style
  separate packages: both apps share the runtime and test runner of `server/`).
- D2 (seam in Part 04 code): Chapter 5.1 Lab B adds ONE optional field,
  `createServer?: (options: OrderServerOptions) => Server | Promise<Server>`, to
  `StartOptions` in `server/src/app/start-app.mts` (default `createOrderServer`), so
  Express and Nest are hosted by the same `startApp` (config, logger, probes, drain,
  shutdown, diagnostics) instead of a fourth copy of the wiring. Additive; the 263
  server tests and every Part 04 entry point are unchanged. This is the only change to
  `server/` in Part 05.
- D3 (how NestJS runs): Nest 12 needs legacy (experimental) decorators and, for
  type-based injection, `emitDecoratorMetadata`. Probed 2026-12-29: Node type stripping
  rejects it; `tsx` (esbuild) starts with `experimentalDecorators` but emits no
  `design:paramtypes`, so injected services are `undefined` (a 500); `tsc` emit with the
  repository's strict options plus the two decorator flags works, with no parameter
  properties (`erasableSyntaxOnly` stays on). Decision: `api-nest/` is built with `tsc`
  into `api-nest/dist/` and its tests run on the output (`test:nest`), chained after the
  existing `tsx` test command in `npm test`; the idiomatic type-based injection is kept.
  Fallback (explicit `@Inject()` on every parameter with `tsx`) only by a recorded
  decision in the 5.3 chapter plan. The 5.3 clinic shows the `tsx` failure.
- D4 (validation): `StandardSchemaValidationPipe` with Zod (Nest 12 ships it; Zod 4.6.7 is
  already the course's Standard Schema library) is the primary path; `class-validator` and
  `class-transformer` run in `examples/5.4/` as the incumbent comparison, with the fact
  that `class-transformer` was last published 2022-12-09.
- D5 (auth): 5.5's guard reads the stub tokens of Section 3.8.8; Passport, JWT, sessions,
  RBAC are named only (Part 08). Every example says "not a credential".
- D6 (data): 5.7 stops at the repository port: three adapters (the Part 04 file store,
  an in-memory fake, `node:sqlite` in `:memory:`) and one adapter suite; ORMs are
  compared in prose and not installed (Chapter 6.9 owns them). `node:sqlite` is owned
  by 5.7 as "the smallest SQL driver", with SQL itself forwarded to Chapter 6.2 (the
  Part 04 plan had left `node:sqlite` to Part 06; the Part 06 plan may cross-reference).
  No PostgreSQL runs in Part 05.
- D7 (queues): the lab queue is a port with an in-memory adapter so `npm test` needs no
  Redis; BullMQ (6.9.7) with `@nestjs/bullmq` (12.1.0) runs only in `examples/5.8/`
  against a throwaway `redis-server` 7.0.15 on a free port, and is not a dependency of
  `acme-orders`.
- D8 (transports): 5.9's lab uses `Transport.TCP` (tests on port 0); the Redis transport
  runs in `examples/5.9/` only; NATS, MQTT, RabbitMQ, Kafka, gRPC and WebSocket gateways
  are named (7.6, 7.7, 7.9).
- D9: Express 4 versus 5 is owned by 5.1 (built from `History.md` on GitHub raw and
  runs); Nest 11 to 12 by 5.10.
- D10 (sources): `docs.nestjs.com` and `expressjs.com` returned 403 through the proxy and
  the Nest docs repo paths tried 404, so chapters take behaviour from runs, shipped
  typings and READMEs, and Express's GitHub `History.md`; an unfetched doc fact is
  "recalled, verify" with the page named.
- D11 (versions, checked 2026-12-29): NestJS 12.5.1 -> 12.8.0 (published today, probed;
  all `@nestjs/*` core packages at one version; the 5.3 plan may re-pin the set once to
  a newer 12.x and then holds it); NestJS CLI 12.0.13 -> 12.1.0 (typescript `~6.0.2`);
  Express 5.3.0 and `@types/express` 5.0.6 added; TypeScript pin 6.0.3 KEPT although npm
  `latest` is now 7.1.2 (stable 2026-12-17), because `@nestjs/cli` still needs
  `~6.0.2` and typescript-eslint 8.79.0 still peers `<6.1.0`; Node 26.14.0 pin kept
  (26.15.1 current, 27.0.0-alpha only); `@types/node` 26.6.6, tsx 4.23.15 (latest
  4.23.18) and Zod 4.6.7 kept. New rows: `@nestjs/config`, `schedule`, `event-emitter`,
  `bullmq`, `terminus`, `platform-fastify`, `class-validator`, `class-transformer`,
  Redis 7.0.15 and the named-only packages (course/versions.md "Part 05 tooling").
  PostgreSQL 16.15 binaries exist locally but the pin is 18 and Part 05 runs none.
- D12 (budget): 10 chapters, 6,400 average, total 64,000, ceiling 70,000 (hard 7,000 each;
  Part 04 ended 7.1% over budget); 164 section files (94 core sections, 6 closing
  sections per chapter plus the opening). 5.3 and 5.5 are the heaviest teaching
  chapters; 5.4, 5.7 and 5.8 cut exercises and interview text before a lab file.
- D13: accepted gaps: OpenAPI/Swagger, API versioning policy, GraphQL, WebSocket gateways,
  gRPC, CQRS, rate limiting, CORS, helmet, authentication and authorization, ORMs and
  Redis internals, the observability stack, Nest monorepo mode and standalone apps.
- D14: the Fastify adapter is named in 5.3 and measured in 5.10 against the Express
  adapter with `server/bin/load.mts` (shape assertions only).
- D15 (TypeScript): the repository's strict erasable subset in `api-express/`; in
  `api-nest/` the same plus `experimentalDecorators` and `emitDecoratorMetadata` (no
  parameter properties, no enums, no namespaces). The style guide's erasable rule is
  unchanged for everything else.
- D16: chapter order unchanged (5.1-5.10, outline titles fixed). Term ownership in the plan
  (section 3.1): DI, decorators, modules and providers 5.3; controllers, DTO class and
  validation pipes 5.4; middleware (Nest), guards, interceptors, pipes, filters and RxJS 5.5
  (Express middleware 5.1, Express errors 5.2); `ConfigModule`, request context and tenant
  context 5.6; repository, unit of work, `node:sqlite` 5.7; jobs, cron, BullMQ 5.8;
  transports and message patterns 5.9; Terminus, Nest logging, shutdown hooks, Fastify,
  upgrades 5.10.
- D17 (tests): `node:test` + `fetch` on port 0 plus `Test.createTestingModule` (owned by
  5.3); `supertest` is named, not installed; no test needs Redis, a database or Docker.
- Binding forward references from Parts 01-04 are listed in plan section 3.3 (1.2.5, 1.12.4,
  1.7.3, 1.7.6, 4.7.3/4.7.4/4.7.16, 4.11.16, glossary `multi-tenancy`, the Part 01 plan's
  DTO validation note).

## 2026-12-29: Chapter 5.1 plan (Express Internals; approved automatically by standing delegation)

Plan: course/plans/chapter-5.1.md (Status: approved, automatic, 2026-12-29). Section list:
5.1.01 why; 5.1.02 request listener and settings; 5.1.03 `req` and `res`; 5.1.04 the
middleware contract; 5.1.05 routers and routes; 5.1.06 path syntax in Express 5; 5.1.07
built-in middleware and body parsing; 5.1.08 lifecycle and async handlers; 5.1.09 Express
4 versus 5; 5.1.10 reading the `router` package; 5.1.11 lab A; 5.1.12 lab B; 5.1.13
clinic; 5.1.14 exercises (6); 5.1.15 interview (10) and quiz (9); 5.1.16 summary and key.
Default mapping kept (one why, nine core, two labs, clinic, exercises, one questions
file, one answers file). Scratch probes: examples/5.1/plan-probes/ (Node.js 26.14.0,
express 5.3.0, express 4.22.3 for the comparison runs). The Part 05 decisions D1-D17
apply; the planner's recommendation was taken on every open point:

- D18 (generated sections): `build-section.mjs`, `build-key.mjs`, `check-blocks.mjs` and
  `samples.mjs` continue for all of Part 05 (copied from `examples/4.11/` by the writer
  of 5.1.01, who also changes "Chapters 4.7-4.11" to "4.7-5.x" in CLAUDE.md and
  course/style-guide.md section 6). A chapter plan may drop them with a reason.
- D19 (budget): 16 files, 5,920 planned prose words against the Part budget of 6,500, on
  purpose: the 4.x chapters ended at 6,649 to 7,000 after a fix pass of 600 to 900 words;
  the plan leaves 1,080 words under the 7,000 cap. Key hard stop: 1,450 words.
- D20 (contract details): the lab router is `express.Router({ strict: true,
  caseSensitive: true })` because the default router answers `GET /orders/` with 405 and
  `/ORDERS/PO-1` with 200 (probe), unlike the Part 04 path switch; the lab app disables
  `x-powered-by` and `etag` so the three implementations send the same headers; the suite
  asserts `content-type` with `startsWith("application/json")` (Express adds a charset).
- D21 (suite scope): the shared suite excludes oversize body, bad JSON, empty body, bad
  `%` escape, a throwing handler, `HEAD` and `OPTIONS` until 5.2's error middleware
  exists; Express answers those with its default HTML page (and `finalhandler` waits for
  the request to finish: a declared length with no body gets no answer until a server
  timeout), `HEAD` on a GET route is 200 where the path switch says 405. Lab A prints the
  differences as 5.2's work list.
- D22 (tests): target +49 (about 618) instead of the Part plan's +32 (about 601): the
  suite runs against two implementations and the seam has its own test file.
- D23: `api-express/bin/serve-express.mts` is a one-process entry through
  `startApp(env, { signals: true, createServer: createExpressServer })`; `WORKERS` is not
  read.
- D24: names: `createExpressApp(options)` returns the Express app;
  `createExpressServer(options)` returns the `http.Server` and is the seam's value.
- D25: `express` 5.3.0 and `@types/express` 5.0.6 are added to the ROOT `package.json`
  devDependencies by the writer of 5.1.02 (examples) and to `acme-orders/package.json` in
  Lab A; Express 4.22.3 is installed only in a `mktemp -d` for 5.1.09's comparison.
- D26 (files beyond the Part plan): `api-contract/store-fixture.mts` (one fixture for both
  implementations) and `server/test/start-app-create-server.test.mts` (the closed
  `start-app.test.mts` stays untouched). `server/src` changes in exactly one place
  (D2).
- D27 (teaching the router): `router.listRoutes()` (documented in `router` 2.3.0's
  README) is the way to print a route table; `Layer` internals are read, flagged
  "internal implementation detail" (the README's words) and never depended on; the
  `express.router.request` `diagnostics_channel` tracing is named once, Section 9.7.
- Facts that differed from the Part plan's expectations or are new: `req.query` is a
  getter; `res.send(404)` is status 200 with body `404`; Express 5 `res.send(201, "x")`
  and `res.json(obj, 201)` change meaning silently; with `NODE_ENV` unset the default
  error page includes the stack; the request context survives `express.json()` and an
  `await` but an unbound `res` `close` listener loses it after a client abort; the Part 04
  probes and drain work on `http.createServer(options, app)` with no change.
- Versions: no pin changes. The writer of 5.1.01 adds two rows to course/versions.md
  (Express 5.3.0 resolved dependencies: `router` 2.3.0, `path-to-regexp` 8.4.2,
  `body-parser` 2.4.0, `finalhandler` 2.1.1, `qs` 6.17.2; Express 4.22.3, comparison only).
- Needs the author (none blocks the writing): (1) the +49 test target and the new files
  of D22 and D26; (2) lockfiles are ignored by git, so `router` below 2.3.0 is possible on
  an old checkout (the chapter guards with `typeof`); (3) the Express guide pages stay
  unreadable (403): the chapter marks guide-only facts "recalled, verify".

## 2026-12-29: Section 5.1.1 (Why this matters)

- **D28** The 5.1 build machinery is copied from `examples/4.11/` (build-section, build-key,
  check-blocks, samples) with chapter ids and the plan's 15 file names; `mutate.mjs` and
  `mutants-report.mjs` stay with the Lab A writer. The 5.1.1 version box lists `router`
  2.3.0 as resolved, not pinned (`examples/5.1/probe-versions.sh`, two equal runs).
  CLAUDE.md and style-guide section 6 now say "4.7-5.x" (D18). 149 prose words, target 150.
- **D29** Root `package.json` gained `express` 5.3.0 and `@types/express` 5.0.6 in
  devDependencies (D25) with `--save-exact --ignore-scripts`. The root `package-lock.json`
  is tracked here despite the `.gitignore` line (the chapter plan assumed it ignored);
  `npm install` updated it (75 packages added, and one removed with a rewritten
  `happy-dom` dependency list; `happy-dom` still imports). 5.1.2 is 347 prose words
  (target 360).

- **D30** 5.1.3 is 342 prose words (target 370). Run facts differ from F7 in one detail: the plan's `res.json` against `res.send({})` comparison is shown as equal JSON bodies (`res.status(201).send({ n: 1 })` and `res.json({ n: 1 })`). `res.locals` and `app.locals` are shown in the same run as `req` (`req-res.mts`), not a separate one.

- **D31** 5.1.4 is 366 prose words (target 400). Plan facts differ from runs in two details: (1) the plan said a layer that never answers hangs "until `requestTimeout`"; `hang.mts` (`requestTimeout` 400, check interval 100) shows 0 bytes and an open socket at 1500 ms, so the section states only that run and claims no timeout ending; (2) the `next(err)` path is named, not run, because without error middleware it prints the default error page with a stack (5.1.13 and Chapter 5.2).

- **D32** 5.1.5 is 359 prose words (target 390, ceiling 421). Differences from the plan's leads: no `GET /orders/` 405 row in `strictness.mts` (the Lab A differences table keeps that case, F12); `app.route` is shown in `methods.mts`, not `router-routes.mts`; the `router.param` print is a `res.locals` value (`seen=ref=PO-9`). The run shows `HEAD` 200 on a route with no `.head` and `OPTIONS` `Allow: GET, HEAD` on a `.get`-only route; no cause is claimed. Express sent no 405 by itself (`POST /only-get` 404); `OPTIONS /orders` with an `.all` was 405.

- **D33** 5.1.6 is 297 prose words (target 320, ceiling 346). Differences from the plan's leads: (1) F5's `/orders/:ref.json` gave `ref` "42.json" because the probe had `/orders/:ref` registered first (route order, 5.1.5), not because the dot joins the name; on its own app the run gives `ref` "42" for `/dot/orders/42.json` and 404 for `/dot/orders/42`, so the dot is literal. (2) The plan's F15 file is split: `params-types.mts` runs and is type-checked by `npm run typecheck:examples`; the wrong-name and wrong-type lines live in `examples/5.1/broken/wrong.mts` (excluded from the typecheck), and `probe-path-syntax.sh` saves its `tsc` errors in `params-wrong-output.txt`; the plan's `req.body` and `req.query` type lines are not shown (5.1.7). (3) `paths.mts` sets `app.set("env", "test")` so the final handler does not log the stack (no absolute path in the output). The error texts are printed up to the `;` (the pathToRegexpError URL is left out). The bad escape is shown as status, type and first line of the page.

## 2026-12-29: unrelated draft branch removed from the notes

At the author's request, every mention of an unrelated draft branch was removed from
course/decisions.md, course/plans/part-04.md and course/plans/section-brief.md. The
branch itself could not be deleted from the build sandbox (the proxy refuses ref
deletion); the author deletes it on GitHub.

- **D34** 5.1.7 is 344 prose words (target 370, ceiling 400). Differences from the plan's leads: (1) the 413 error object is shown by a wrapper that calls `express.json` with its own `next` (no error middleware, which is 5.2's); (2) the declared-length run goes further than F16: after 1500 ms with no bytes the client sends the 1000 bytes and the 413 arrives, which with the quoted `finalhandler` lines (index.js 287-292) shows the reply waits for the request to finish; the plan's `requestTimeout` end of the wait is not run (section says "not run to the end"); (3) `body-cut.mts` is a cut copy of `readBody` exported and imported by `body-limit.mts`; (4) the empty-JSON-body and wrong-content-type cases of Express 4 are not run here (5.1.9); (5) `static.mts` uses `node:http` for the 304 and a temp folder removed in `finally`; (6) the advisory sentence names no CVE (none read in a History file: `body-parser` and `express` History files are not in the installed packages).

- **D35** 5.1.8 is 357 prose words (target 390, ceiling 421). Differences from the plan's leads: (1) one saved run of the lifecycle events was equal in both runs (`finish`, `close`, `req` `close`), the section still says the order is not a contract; (2) the late-error client failed with `other side closed` in both runs, so `headers-sent.mts` prints the `cause` message; the destroyed socket is cited from `finalhandler` index.js lines 118 to 123, not inferred; (3) `async-handlers-v4.sh` (shared with 5.1.9) copies `async-handlers.mts` into a `mktemp -d` folder with Express 4.22.3 and deletes it; (4) `context-chain.mts` uses `context-cut.mts` (a cut copy of the lab's request context) and shows the abort case with an unbound and a `bindContext` close listener (`LOST` against the id; no cause claimed); (5) the callback-style API claim (a `setTimeout` callback that throws) is named "not run".

- **D36** 5.1.9 is 301 prose words (target 330, ceiling 356). Differences from the plan's leads: (1) `req.param` and `app.param(fn)` are not run (named only through the saved History.md line for `req.param()`); `app.param(fn)` is dropped; (2) the plan's side-by-side is two blocks in one saved file (5 then 4), and the async row is cited from 5.1.8's `async-handlers-v4-output.txt`, not re-run; (3) deprecation warnings are captured by wrapping `process.stderr.write` and printed without the date or stack; (4) History.md was fetched by `probe-v4v5.sh` (printed "not run" if unreachable) and only filtered lines are saved: Express 5.3.0 does not ship History.md, 4.22.3 does; (5) no support-window claim is made beyond "recalled, verify"; no CVE number is named (the 5.2.1 line is cut before it); (6) the alpha-release signature lines are saved but the section names only categories (trim-order item 2 not needed).

- **D37** 5.1.10 is 289 prose words (target 320, ceiling 346). Differences from the plan's leads: (1) `layer-peek.mts` reads the stack through a local type (`as unknown as Peek[]`) rather than the typings' `ILayer`, which still declares Express 4's `regexp`; the run found `typeof layer.regexp` `undefined` on all three layers; (2) the route's own layer is named `handle` and the user's handler sits one level down (`getOrder get`), as F2 said; (3) `route-table.mts` types the router as `{ stack; listRoutes? }` (the shape `router/index.d.ts` calls `MountedRouter`), because the Express typings do not declare `listRoutes` on `app.router`; it ran under `tsc` and `node`, and a missing `listRoutes` prints a line instead of throwing; (4) the excerpt is `layer.js` lines 154-181 (the plan said 154-178, which cut the function), saved by `probe-router-internals.sh` with a `sed -n` line, MIT licence file `LICENSE`; (5) the tracing channel is named from the README (`## Diagnostics`) and `HISTORY.md` 2.3.0, not run, and points to Chapter 9.7 (there is no Section 9.7, `check-refs` would flag it). Strict pgrep prints nothing.

- **D38** 5.1.11 (Lab A) is 350 prose words (target 350, ceiling 378). Counts: new tests 27 as planned (11 Part 04 server + 11 Express + 5 router); `npm test` 569 to 596, `node --test server/test/` 263 to 274. Differences from the plan's leads: (1) the lockfile change is 950 insertions and 4 deletions (155 to 230 packages; `@types/react`, `csstype`, `debug`, `ms` lost `"dev": true`); `acme-orders/package-lock.json` is tracked (the plan said ignored); `package.json` gained a trailing newline from `npm install`; (2) `dev:express` points at `bin/serve-express.mts`, which Lab B creates, so the script fails until 5.1.12; (3) the suite asserts three things the plan did not list, added after an unsaved first mutant run left their mutants alive: no `x-powered-by` (health case), no `etag` (round-trip case) and, in the four 405 cases, a POST carries the body `{` (a 405 never reads the body, which kills a global `express.json`); the router test for a rejecting `store.put` also asserts no `Location`; (4) the demo needs a server entry before Lab B, so `examples/5.1/lab-a-server.mts` starts the Part 04 server or the Express app on port 3701 over `openTempStore()`; (5) `tsconfig.json` of `api-express` carries a `// file:` comment line (JSONC, `tsc` accepts it); (6) the mutant run is 102 candidates (79 generated from `router.mts`, `app.mts`, `store-fixture.mts`, 23 hand-written: 11 on the router, 12 on the Part 04 server's `http-server.mts`) against the plan's about 55; 98 ran, 4 skipped, 7 hung (exit 124, none needed the kill, no process left), 16 survived, each with a reason in `lab-a-mutant-reasons.tsv`; the `strict`/`caseSensitive` survivors are closed by 5.1.12's strictness case (the plan puts it in Lab B's suite, so the suite stays at 11 cases here); the unawaited `pipeline` survivor waits for 5.2's export-error work; seven survivors are the fixture, which has no test of its own (plan); (7) `README.md` is not touched in Lab A (the plan gives the bullet to Lab B). Lab B's totals: 596 + 22 = 618 as planned. Differences table (`lab-a-differences-output.txt`, two equal runs): `HEAD` 405 against 200; errors as the default HTML page (404, 400, 413) against JSON; empty body 400 `BAD_JSON` against `INVALID_ORDER`; `text/plain` 201 against 400; the id echo missing on Express until Lab B; `OPTIONS /orders` is the same 405 on both.

- **D39** 5.1.12 (Lab B) is 366 prose words (target 370, ceiling 400). Counts: new tests 23 (plan 22): the suite's four cases on both servers (8), `request-context` 3, `access-log` 3, `express-server` 3, `start-app-create-server` 3, `serve-express` 3; `npm test` 596 to 619 (plan 618), `node --test server/test/` 274 to 281, `npm run typecheck` 0. Differences from the plan: (1) `serve-express.test.mts` has three tests, not two: a first mutant run left the exit-code, `--dir`, `--port` and crash-handler mutants of `serve-express.mts` alive, so one test launches the child with flags that must beat a bad `PORT` and a different `DATA_DIR`, one asserts exit 2 for a bad `PORT` and exit 1 plus a `"process failing"` line for a store folder below a file, and the SIGTERM test also checks that `DATA_DIR` was the store folder; (2) changing `app.mts` and `order-api.suite.mts` would have made 5.1.11 print files that no longer match them, so 5.1.11's template now prints `examples/5.1/chapter-state/app.mts.txt` and `order-api.suite.mts.txt` (the Lab A state; the generated book file of 5.1.11 is byte-identical to before) and `check-blocks.mjs` accepts a block equal to that copy as well as to the file (the Part 04 precedent of `examples/4.7/chapter-state/`); (3) `createExpressServer` reads `checkIntervalMs` (the `OrderServerOptions` name) for `connectionsCheckingInterval`; the plan wrote the Node option name; `@types/node` does not declare `server.connectionsCheckingInterval`, which exists at run time (the test reads it through a local type); (4) the plan's ports 3702 and 3703 are used by the demo as written (3701 was Lab A's); (5) the strict/caseSensitive survivors of Lab A are killed by the suite's strictness case (three `strict` mutants, all killed); the unawaited export `pipeline` survivor stays for Chapter 5.2; (6) mutants: 112 candidates (69 generated from the six new Express files, 43 hand-written: 7 request-context and 4 access-log, 7 api-express `http-server.mts`, 3 router, 12 `start-app.mts`, 10 Part 04 `http-server.mts`) against the plan's about 55; 2 skipped (`<` and `>` of a type, does not parse), 110 run: 89 killed, 18 hung (exit 124, none needed the `-k` kill; three left a spawned child that the script killed by pid), 3 survived: two swapped settings (`app.disable`, `app.set`, `app.use` in either order) and the `await` before `startApp` in `serve-express.mts` (equivalent: `lab-b-await-output.txt` shows the same `unhandledRejection` origin and exit 1 with and without it); two identical runs; a killed or hung mutant leaves its temporary folders in the scratch `TMPDIR` (14), the repository is unchanged; (7) the dev script `dev:express` of Lab A now works; (8) `README.md` gets one bullet for `api-express/` and `api-contract/`; (9) the demo shortens an access line (`short()` in `lab-b-demo.sh`: method, status, tenant, route, id) so the printed block stays within 90 characters; (10) site `npm test` was not run: no book convention changed.

- **D40** 5.1.13 is 226 prose words (target 240). Plan facts that differed from runs: (1) case (c) `/orders/export` after `/orders/:ref` answers 200 with `ref` `export`, not 404 (`route-order-output.txt`, `clinic-stack-output.txt`); (2) the `Missing parameter name at index 8` and `req.body` cases reuse saved runs (`paths-output.txt`, `order-matters-output.txt`) instead of new ones; (3) the hang case uses a client timeout of 300 ms and a per-layer trail, not the `requestTimeout` end (D31); (4) `DEBUG` run: 4 `router:` lines (`router:route`, `router:layer`) plus one `router dispatching`, not 26, since the probe app is one route; `DEBUG_HIDE_DATE=1` and a `sed` strip the date and the `+ms` suffix, and the absolute `views` path line is filtered out; (5) the `NODE_ENV` run prints booleans for the message and the stack, not the page. No closed section edited.
- **D41** 5.1.14 is 130 prose words (target 130, ceiling 140). Differences from the plan's leads: (1) the plan's exercise 6 ("write the test that proves an in-flight request finishes and a later request on a kept-alive socket gets `Connection: close`") is `provesDrain(drain)`, a test-of-the-test like 4.11's `showsOverrun`: the check runs it against a proper drain (must give true) and two broken ones (cut at once; never marked draining: must give false). The later request is pipelined on the same raw socket as the in-flight one (an idle kept-alive socket would be closed by `drainServer` before a later request); it imports the real `withProbes`, `createHealth` and `drainServer` from `acme-orders/server/src/http/` (no change there); (2) exercise 5 is a `close` listener with `res.writableFinished` (one line, `aborted` for a client that left), tested with three abort cases (no headers, headers sent, ended but not flushed) so `writableEnded` and `headersSent` mutants die; the timing middleware is mounted inside a router at `/api` so `req.url` and `originalUrl` differ; (3) exercise 2 needs `req.is(["json", "+json"])`: `req.is("json")` alone returned `false` for `application/vnd.acme.order+json` in a run; (4) exercise 3's starter keeps an Express 4 `res.send(201, ...)` through a local cast type (the Express 5 typings reject it) so the file still passes `npm run typecheck:examples`; a rejection with no value shows the wrapper bug (`catch(next)` falls through to 404; Express 5 gives 500); (5) the solutions live in `examples/5.1/solutions/ex-*` (the 4.11 layout) for 5.1.16's `@@slice@@`; the book section prints no solution; (6) mutants: 204 candidates (167 generated by `mutate.mjs` with `MUTATE_FILES`, 37 hand-written) against the plan's about 50, 11 skipped (do not parse or type position), 193 run: 132 killed, 17 hung (all exit 124 at 15 s; a proof line shows `timeout -k` ends a process that ignores SIGTERM with 137), 44 survived. Survivors: 8 in `trail.mts` are dead layers or type annotations (equivalent), 36 in `drain-test.mts` are early-exit conditions, cleanup, constants and two gaps (a socket `error` handler no drain triggers; the two answers arriving in one data event), each with a reason in `exercise-mutant-reasons.tsv`; `json`, `port`, `table` and `timing` have no survivor. The scratch copy links the root `node_modules` and `acme-orders`; one probe takes about 6 minutes, never two at once. No closed section edited.

- **D42** 2026-12-29 (Section 5.1.15): the quiz runs as one program, `examples/5.1/quiz/quiz.mts`, with all nine items as one-line outputs (the plan asked for at least three run items); quiz item 7 reads `listRoutes()` (router 2.3.0) on a table router and item 9 uses a trail that includes the `a` note layer, so its answer line starts with `a /e`. Answers live in `examples/5.1/quiz-answers.md` for the 5.1.16 key writer; the book prints no answer.

- **D43** 2026-12-29 (Section 5.1.16): the key is built by `build-key.mjs` from `examples/5.1/key-template.md` and saved files only (no new run). It is 1,440 prose words against the plan's 1,150, under the hard stop of 1,450: the ten interview notes at 100 to 103 words each are 1,014 of them, which the plan's 1,150 could not hold; the chapter lands at 5,916 prose words before review, leaving 1,084 under the 7,000 cap. Further reading links only pages fetched on 2026-12-29 (status 200: nodejs.org `http`, raw.githubusercontent.com Express `History.md`, router and body-parser READMEs); the Express guides and the Nest documentation are named as recalled, with no link (403 through the proxy). Quiz answers print the saved `quiz-output.txt` and five `@@evidence@@` greps; exercise solutions use `@@code@@` and `@@slice@@`. No closed section edited; no glossary term added (all 5.1 terms of the plan already present).

## 2026-12-29: Chapter 5.1 fix pass (reviews/chapter-5.1.md)

All eight "Needs author decision" items were delegated and the reviewer's recommendation
was taken on each; no finding was declined.

- **D29 correction** (D29 itself is not rewritten): the root lockfile gained 75 packages and
  **none was removed**; the `happy-dom` 21.0.4 entry is byte-identical before and after (the
  diff showed its dependency lines as removed and re-added only because inserted packages
  re-aligned the hunk). 162 to 237 packages at the root; 155 to 230 in `acme-orders`.
- **D44** Interview-note word counts (5.1.16, and by the same rule 4.8 to 4.11) count the
  whole paragraph **with the bold heading** by a whitespace split; notes of Chapter 5.1 are
  100 to 107 words by it (92 to 101 without the heading). Recorded once; no text change.
- **D45** Chapter 5.1 fix pass. (1) F-3 option (b): 5.1.11 says the differences and mutant
  outputs are from the Lab A state (commit 5fd6602); the headers of `lab-a-differences.mts`,
  `probe-lab-a-mutants.sh` and `lab-b-await-check.sh` say they read the live tree, so they
  cannot reproduce at HEAD; the saved outputs are kept. (2) F-14: one test added to
  `express-server.test.mts` (a configured `bodyLimit: 10` reaches the router through the
  server: 10 bytes pass the parser, 11 are 413): Lab B 24 tests (was 23), `npm test` 620 (was
  619), `node --test server/test/` still 281 (the test lives in `api-express/`); it also pins
  the boundary, so no gap is disclosed. The reviewer's mutants B1 to B5 are all killed; Lab B
  mutants re-run twice (112 generated, 2 skipped, 110 run: 89 killed, 18 hung, 3 survive,
  identical to before; baseline 52 tests, was 51). (3) F-13: the 77% exercise-mutant kill rate
  (132 + 17 of 193; `ex-drain` 46 of 82) is accepted and stated against the plan's 90%; the
  `markReady` rows are "Gap" and the `5_000` rows "Gap by design". (4) F-8 is source-shown:
  5.1.5 quotes `route.js` (`method === 'head' && !this.methods.head`); the cause of `HEAD`
  200 left the "not verified" list. (5) F-1: the `body-parser` advisory is cited by package
  and version (`^2.3.0`, Express 5.3.0 `History.md`), not by CVE number; `::: version` boxes
  in 5.1.6 to 5.1.10. (6) F-16: 5.1.1 is 215 prose words, above the plan's 150 (a plan
  change: scenario, four-item objectives, the fuller prerequisites, `@types/node` in the box).
  (7) `body.mts` gained three `req.is` cases (exercise 2 needs `req.is`); the `lab-a-package`
  output now says "now devOptional" and "now production"; the `lab-b-diff` command is limited
  to `server/src`. (8) Chapter prose 6,817 words (was 5,916); 5.1.16 is 1,442 (hard stop
  1,450). No closed section edited.

## 2026-12-29: Chapter 5.2 plan (Express Error Handling, Validation & Project Structure; approved automatically by standing delegation)

Plan: course/plans/chapter-5.2.md (Status: approved, automatic, 2026-12-29). Section list:
5.2.01 why; 5.2.02 error-handling middleware and the catch-all 404; 5.2.03 the paths that
skip the handler (final handler, headers sent, a client that left, a callback throw, the
declared-length wait); 5.2.04 the query string; 5.2.05 validation middleware and typed
requests; 5.2.06 structure by hand: layers and feature folders; 5.2.07 the composition
root `createApp(deps)`; 5.2.08 prefixes and versioned mounts; 5.2.09 testing Express
without a server and with one; 5.2.10 where Express stops helping; 5.2.11 lab A: errors,
validation and the list; 5.2.12 lab B: feature folders and the composition root; 5.2.13
clinic; 5.2.14 exercises (6); 5.2.15 interview (10) and quiz (9); 5.2.16 summary and key.
Default mapping kept (one why, nine core, two labs, clinic, exercises, one questions file,
one answers file). Scratch probes: examples/5.2/plan-probes/ (Node.js 26.14.0, express
5.3.0, zod 4.6.7; the tree at the end of Chapter 5.1, `npm test` 620). The Part 05
decisions D1-D17 and the 5.1 decisions D18-D45 apply; the planner's recommendation was
taken on every open point:

- **D46** 16 files, 5,850 planned prose words (Part plan budget 6,400; 550 under on
  purpose, about 1,050 left for the fix pass under the 7,000 cap). The 5.1 lessons applied:
  sections landed at 90 to 95% of target, the key ran 290 words over (so it is budgeted at
  1,400, with a hard stop at 1,450: ten interview notes alone are about 1,014 words by the
  D44 count), the fix pass added about 900 words.
- **D47** Generated sections continue (D18); the writer of 5.2.01 copies the builders from
  `examples/5.1/` into `examples/5.2/`; CLAUDE.md and the style guide already say "4.7-5.x"
  and are not edited.
- **D48** The error layer reuses `handleError`, `mapError` and `HttpError`
  (`server/src/http/`) unchanged. A `toKnownError` adapter turns the body-parser shape
  (`status`, `type`: `entity.too.large` 413 `BODY_TOO_LARGE`, `entity.parse.failed` 400
  `BAD_JSON`, any other 4xx `BAD_REQUEST`) into an `HttpError`; everything else passes
  through to `mapError`. One function answers; the layer does not read `NODE_ENV` and never
  copies `err.body` (probe: a `SyntaxError` from the JSON parser carries the raw body text).
- **D49** Validation is Zod 4 in `validate({ params, query, body }, codes?)`, typed by its
  schemas (`RequestHandler<P, unknown, B, Q>`). A failure is a `RequestValidationError`
  (an `HttpError`, 400) whose message is the issues as `path: message` joined by `; `, the
  format of `parseSupplierOrder`, so the `INVALID_ORDER` bytes do not change; the body carries
  no `issues` array (error-format policy: Chapter 7.1). `req.query` is a getter in Express 5
  (assignment throws `TypeError`), so it is replaced by `Object.defineProperty`; `req.params`
  and `req.body` by assignment. Default codes `INVALID_PARAMS`, `INVALID_QUERY`,
  `INVALID_BODY`; the order route passes `INVALID_ORDER`.
- **D50** The body schema is an adapter over `parseSupplierOrder` (`z.unknown().transform`
  with `ctx.issues.push`). `supplierOrderSchema` stays unexported: exporting it would change
  the export-name contract test of Section 1.8.8 (closed); `src/` is unchanged in Part 05.
  5.4 may revisit this with its own recorded reason.
- **D51** Query numbers use a regex, `transform(Number)` and `pipe(z.int().min(1).max(100))`
  with a default of 20, not `z.coerce.number()` (probe: `"0x10"` is 16, `"1e2"` is 100,
  `" 7 "` is 7, `""` is 0). Unknown query keys are stripped (`z.object`); the app's `query
  parser` stays `simple`.
- **D52** `GET /orders?limit&cursor` pages over the log lines: the position of first
  appearance rides in the cursor's `createdAtMs` field (the store has no clock; a comment
  says so), `id` is the ref, `pageAt` takes the page. The service checks that the cursor's id
  is the ref at that position (`AppError("INVALID_INPUT")`): a consistency check, not a
  signature (Chapter 8.11). Maximum limit 100, default 20.
- **D53** The shared suite takes a **scenario** (`normal`, `small-limit`, `failing-put`,
  `failing-export`) built by `openTempStore`, and `features.list`; six new cases run on both
  servers (bad JSON, oversize, declared length answered at once, bad `%`, store failure is 500
  `INTERNAL`, export failure) and three list cases on Express; the 405 table is per feature.
  `server/test/contract.test.mts`, `api-express/test/contract.test.mts` and
  `api-contract/*` change; no `server/src` file changes.
- **D54** The declared-length wait of Section 5.1.7 is closed by a `declaredLength(limit)`
  layer before the parser (Part 04's `readBody` rule). **Finding**: 5.1.7 attributed the wait
  to `finalhandler` from source lines; with a custom error handler the client still waits,
  because `body-parser/lib/read.js` calls `dump(req, ...)` (`onFinished(req, callback);
  req.resume()`, lines 156 and 244-251) before `next(err)`. A chunked body over the limit
  still waits (disclosed, Part 08). 5.2.3 states the correction in one sentence; 5.1.7 is
  **not** edited (closed); the author may order an edit of its template.
- **D55** Structure: `orders/{router,controller,service,repository,schemas}.mts` under
  `createApp(deps)` (`repository`, `logger`, `bodyLimit`, `prefix`); `createExpressApp(
  options)` stays as the 5.1 adapter, so `createExpressServer`, `serve-express.mts` and the
  seam do not change; `/health` is a small router outside the prefix; `prefix` is `""` or
  `/segment...` (a `RangeError` at start: `app.use("v1", r)` matches nothing and raises no
  error); the app enables `case sensitive routing` and `strict routing` (`/V1/orders` is 200
  without it); the error layer is mounted last.
- **D56** Test target +49 (about 669): Lab A +36 (656), Lab B +13 (669); `node --test
  server/test/` 281 to 287; `node --test api-express/test/` 33 to 76. This replaces the Part
  plan's +34 (about 635), computed from the pre-5.1 baseline of 569; the targets of 5.3 to
  5.10 move up by the difference and each chapter records its real numbers.
- **D57** Testing: stubs for middleware (no server), a hand-written fake repository for the
  service, port 0 with `fetch` for the app. A hand-built `IncomingMessage` over a `PassThrough`
  runs an app without a port (probe) but leans on `assignSocket`: shown once, not used.
  `supertest` is named (Chapter 10.4), not installed (D17).
- **D58** `Request` has five type parameters in `@types/express-serve-static-core` 5.1.5 (the
  fifth is `Locals`); the chapter says "four, and a fifth for `res.locals`".
- **D59** `HEAD` stays a documented difference (Express answers it from the `GET` handler,
  including `HEAD /orders/export`; Part 04 answers 405) and is pinned by a test, not made the
  same; `OPTIONS` is already equal (405 with the same `Allow`) and is not added to the suite.

Consequences: 5.4 reuses `listQuery` and the body adapter and runs the same suite (`features.list`
true); 5.5's exception filter wraps the same `mapError`; Part 07 starts pagination and error
format from this chapter's query and body; Part 08 receives the chunked-body gap, `query
parser: extended` with `allowPrototypes` and `trust proxy`.
- **D60** 5.2.1 is 189 prose words (target 190, ceiling 205). The 5.2 build machinery is copied from `examples/5.1/` (D47); `probe-versions.sh` reads the root `node_modules` instead of installing in a temp folder (express and zod are already installed). The scenario cites the saved 5.1.11 table and 5.1.7 run, no new run; the box omits the resolved-dependency rows (the plan's versions.md rows), which 5.2.3's writer prints from `probe-versions-output.txt` if needed.
- **D61** 5.2.2 is 323 prose words (target 350, ceiling 378). `handle-error-cut.mts` is a cut copy of 4.8.8 (no `AppError`, a plain log function, no request id) plus the new `toKnownError` (D48); the real file is reused unchanged in Lab A. The `fn.length` rule is cited from `router` 2.3.0 `lib/layer.js` lines 107-113 and the falsy-error rule from `index.js` line 353, both read in the shipped source; the arity table and `throw null` run reproduce plan probes P1 and P2 (no difference). The final handler's stderr is dropped in the probe script (it prints absolute paths); Section 5.2.3 owns that line. `next(null)` is run as well as `throw null` (both 404).
- **D62** 5.2.3 is 340 prose words (target 370, ceiling 400 by the plan; section ceiling +8% is 399). Five paths in one section: the final-handler table (`final-handler.mts`, run with `NODE_ENV` unset and `production`), the swallowed `ERR_HTTP_HEADERS_SENT` (`headers-swallowed.mts`: the swallowing handler left the client with no end of body in 1500 ms, the `res.headersSent` check with `next(err)` closed the socket), the throw in a timer and a forgotten promise (`callback-throw.mts`, child process, exit 1 through the Part 04 handlers), and the declared-length wait (`declared-length.mts`). The headers-sent late error and the client abort reuse the saved 5.1.8 runs (`examples/5.1/headers-sent-output.txt`, `abort-output.txt`) by citation, so no `client-left.mts` was written (a difference from the plan's file list); `examples/5.2/check-blocks.mjs` now also reads `examples/5.1` for saved text lines. The final handler's `console.error` is captured in-process (its stderr line has paths otherwise).
- **D63** Factual-regression fix to closed Section 5.1.7 (D54 follows through): 5.1.7 attributed the declared-length wait to `finalhandler` (`onFinished(req, write)`, `req.resume()`). With a custom error handler the client still got no status line in 1.5 s and the handler ran 0 times until the body was sent (examples/5.2/declared-length-output.txt), and `body-parser` 2.4.0 `lib/read.js` calls `dump(req, ...)` (`onFinished(req, callback); req.resume()`, lines 156 and 244-251) before `next(err)`. Edited only the template `examples/5.1/templates/5.1.07-body-parsing.md` (one sentence replaced; 5.1.7 459 to 458 words, chapter 6,817 to 6,816, 5.1.16 unchanged at 1,442) and rebuilt with `examples/5.1/build-section.mjs` (`--check` equal; `build-key.mjs --check` equal, quiz and answer text untouched). The glossary row "built-in middleware" (5.1.7) repeated the cause and was corrected the same way. Sections touched: 5.1.7 (book and template), course/glossary.md. 5.1.8's `finalhandler` lines 118-123 (destroy after headers sent) are a different claim, re-read in the installed source, and stand.
- **D64** 5.2.4 is 288 prose words (target 310, ceiling 335 by the plan; section ceiling +8% is 334). Three examples instead of the plan's four: `query-coerce.mts` prints the `z.coerce.number()` table and the regex schema side by side (plan: `query-coerce.mts` and `query-schema.mts`), and its issue `code` is printed (the messages were too long for one line). `query-parser.mts` also runs `false` and the key cap under both parsers (1,100 sent, 1,000 kept on each); thirty `a[]` values: an array under `simple` (key `a[]`), an object under `extended`. The step-7 run `broken-limit.mts` shows `+req.query.limit` as `null` in JSON (`NaN`) for a repeated and for a missing `limit`, status 200, empty page; the fixed route uses `safeParse` inline (400 `INVALID_QUERY`), and Section 5.2.5 moves it into middleware. Not run here (left to 5.2.5): replacing `req.query` (the getter workaround; verify there, on 5.3.0). Not run: `qs` `depth`, `strictDepth`, `throwOnLimitExceeded`. `allowPrototypes: true` is quoted from `express/lib/utils.js` 5.3.0, its meaning from the qs README, not run. O6 paid; O14 (the cursor consistency check) stays with Lab B.
- **D65** 5.2.5 is 355 prose words (target 370, ceiling 400 by the plan; section ceiling +8% is 399), version box included. The lab's `validate` is cut into `examples/5.2/validate-cut.mts` (no `acme-orders` import, D49); the body schema in `validate-basic.mts` is an adapter over a hand-written stand-in Result function (D50: `acme-orders` exports `parseSupplierOrder`, not `supplierOrderSchema`). Run finding: a handler annotated with the default `Request` after `validate` does not type-check (the typed query is not assignable to `ParsedQs`), so examples let the handler's `req` be inferred; a handler written apart spells the four type arguments (`typed-request.mts`). Zod messages in saved output use custom messages (`"digits only"`) to keep output lines at 90 characters. The type-level demonstration is `broken/wrong-typed.mts` with `broken/tsconfig.broken.json` (excluded from typecheck:examples); `typed-request-wrong-output.txt` folds `tsc` lines at 86 characters. A `::: version` box is given to 5.2.5 (Express 5 `req.query` getter, Zod 4 `.flatten()` deprecation): its facts are version-sensitive; 5.2.4 had none and stays closed. Error-format policy (an `issues` array) is named as Chapter 7.1's.
- **D66** 5.2.6 is 305 prose words (target 330, ceiling 356). The layered example lives in `examples/5.2/layers/` (`orders/{router,controller,service,repository,schemas}.mts`, each under 25 lines, plus `app.mts` and `app-error-cut.mts`, a cut copy of `AppError` with the one code `INVALID_INPUT`); no `acme-orders` edit. The repository is module-level state here; who creates the store is 5.2.7's step 1. `NOT_FOUND` is answered by the controller (the service returns `undefined`): the status is the edge's decision, and the cut `AppError` has no not-found code (the core has four codes). The edge in `layers/app.mts` maps `AppError` to `HttpError(400, ...)` then calls the cut `handleError`; the lab uses the real `mapError`/`STATUS_BY_CODE`. Behaviour preservation is shown for six requests only and said so. Note for the Lab A writer on typing handlers after `validate`: a named controller typed `Request<Record<string, string>, unknown, NewOrder, Record<string, unknown>>` type-checks after `validate({ body })` (`npm run typecheck:examples`); with a `query` schema the controller must spell the schema's output as the fourth argument (5.2.5 `named`), and an inferred `req` in an inline handler needs no annotation.
- **D67** 5.2.7 is 278 prose words (target 300, ceiling 324). The composed example lives in `examples/5.2/compose/` (`repository.mts` with `memoryRepository` (the fake) and `fileRepository`; `orders/{service,controller,router}.mts` as factories; `create-app.mts` with `AppDeps` `repository`, `bodyLimit` (default `"100kb"`), `prefix` (default `""`, a `RangeError` unless `""` or leading `/`, D55)); it imports the schemas and the cut `AppError` from `examples/5.2/layers/` and duplicates the six-line `edge` of `layers/app.mts` (that file is closed with 5.2.6). `createApp` enables `case sensitive routing` and `strict routing` (D55); the run prints only the first. The broken run reuses `layeredApp()` unchanged, so no closed example was edited. `root-levels.mts` of the plan is not written: the lab files do not exist yet, so the process root is a cross-reference to 4.11.12 and Lab B shows the lab's two roots. The plan's 'no files' fake-versus-real comparison runs over port 0 (a server, no files for the fake); the real repository is a JSON file in a temp folder. Four requests only, and the section says so.

- **D68** 5.2.8 is 240 prose words (target 260, ceiling 281). Examples: `broken/bad-prefix.mts` (step 1 and 7 in one run), `prefix.mts` (matching options table, `""`/`"/"`, label), `two-versions.mts` (same router factory, two controllers; v2 wraps `show` in `data` since the 5.2.7 controller has no list route). Finding: `app.enable("strict routing")` did not change the trailing-slash answer (`/v1/orders/A-1/` stayed 200) for a router made by `express.Router()` with default options, while `case sensitive routing` did reach the mount (`/V1/orders/A-1` 404); so D55's app-level `strict routing` in `createApp` does not by itself make the mounted router strict (cause not isolated by a run; router options are 5.1.5). Not changed in closed 5.2.7. The plan's `listRoutes()` and redirect/deprecation were not used.

- **D69** 5.2.9 is 299 prose words (target 310, ceiling 335). Files: `testing/stubs.mts` (`stubReq`, `stubRes(strict)`, `nextSpy`), `testing/with-app.mts` (`withApp(t, app)`), `testing/no-server.test.mts`, `testing/with-server.test.mts`, `broken/stub-lies.test.mts`, `no-socket.mts`; the fake repository test is one case inside `no-server.test.mts`, not a separate `fake-repository.mts`. Finding: after `res.status(404).json(...)` a second `res.json(...)` raised nothing at the error handler in Express 5.3.0 (status 404 kept), but `res.set(...)` after the answer raised `ERR_HTTP_HEADERS_SENT`, so the step 7 handler sets a header; the stub's `set` and `json` throw when `strict`. The hand-built request worked for GET and for POST with a pushed body (body parsing ran), so the no-socket path was shown once, not used, as D57 says. No glossary term.

- **D70** 5.2.10 is 258 prose words (target 270, ceiling 292). Examples: `returns-app.mts` (`buildApp(forgotten)`: `/v1/orders` with `validate`, `/v1/returns` with the right type argument and, when forgotten, no `validate`), `forgot-validate.mts` (steps 1 and 7: the handler got the raw text and the compiler was silent), `unvalidated-routes.mts` (the by-hand mitigation: `listRoutes()` guarded with `typeof`, as in 5.1.10, posts garbage to every non-read route and flags a 2xx; no `Layer`). The plan's `wiring-size.mts` and `order-of-layers.mts` were not written (the order-of-layers run already exists in 5.2.2 as the mounted-first handler; wiring size is cut by trim order 5 and the word budget), so no wiring count is quoted. The sweep sees only routes present when it runs and posts one body shape; the section says so. Chapter 5.3 named once; 5.4 and 5.5 are not named (Part 05 brief: Nest only as a forward pointer). No glossary term.

- **D71** 5.2.11 is 380 prose words (target 380, ceiling 410), headings and version box included. Files as planned (`errors/{known-errors,error-handler}.mts`, `validation/{issues,validate}.mts`, `orders/schemas.mts`, `middleware/declared-length.mts`, the flat `GET /orders` in `orders/router.mts`, the error layer last in `app.mts`, `openTempStore(scenario)`, `describeOrderApi(name, start, features)`) plus `api-express/test/stubs.mts` (not a `*.test.mts`: the runner glob ignores it). `acme-orders/package.json`, the lockfile, `src/`, `web/` and every `server/src` file are unchanged; `pageAt` comes in through the `#lib/*` subpath import already used by `server/src/http/api-client.mts`. Counts are the plan's: `npm test` 620 to 656 (+36 = suite 6 on the Part 04 server, 9 on Express, error-handler 6, validate 8, schemas 4, declared-length 3), `node --test server/test/` 281 to 287. Deviations and findings: (1) `toKnownError` words a 413 as `body over N bytes` from the parser error's `limit` field (`body over the limit` when it is absent), so the message equals the Part 04 text and `declaredLength`'s; the plan had a constant. (2) The cursor's id is not checked in Lab A (a forged id is accepted, listed as a survivor); the check is Lab B's service (O14). (3) Closed 5.1.11 and 5.1.12 printed live files this lab changes (`app.mts`, `router.mts`, `store-fixture.mts`, both `contract.test.mts`, `orders-router.test.mts`): copies of the pre-Lab-A state are in `examples/5.2/chapter-state/` and the two 5.1 templates point at them by path only (no word changed; both builders `--check` equal, 5.1.16 unchanged); both `check-blocks.mjs` now accept any file of either `chapter-state` folder (the old lookup by file name could not tell two `contract.test.mts` or two states of `app.mts` apart). The suite excerpt of 5.1.12 still matches because the new cases sit before the four it excerpts. (4) Mutants: 259 generated, 42 skipped (24 do not parse, 18 type positions), 217 run (the plan said about 60): the generator of `examples/5.2/mutate.mjs` leaves out the classes `string`, `return` and `statements swapped`, and `lab-a-manual-mutants.mjs` changes the codes, messages, layers, validation places and the Part 04 files that matter (66 in the list after one was dropped); 187 died by a failed test, 10 hung and ended by `timeout` (exit 124, none needed the `-k` kill), 20 survived with reasons (nine equivalent, four observable but untested, two default `bodyLimit` sizes, five cleanup lines); two runs, equal verdicts. A first discovery pass (not saved) found 32 survivors; the error-handler test got boundary inputs (399, 400.5, `"400"`, `null`, 499), the validate test a second `validate` on one request, and the `BAD_REQUEST` message assertion, with no new test, before the two saved passes. The first saved pass printed `NO REASON GIVEN` because the reasons file was written after it: its report was regenerated from its own saved verdicts (`lab-a-mutants-detail-run1.txt.tsv`) and equals the second. (5) The 5.1 survivor (`await` removed from `pipeline`) now dies: killed by "a failing export ends the body, the server lives" (`lab-a-survivor-output.txt`, two runs). A pause (`await setImmediate()`) first put into the failing export stream was dropped: the case passed without it in repeated runs (not saved, so no figure is quoted). (6) `x-request-id` is no longer a difference in the table: 5.1.12 added the context layer; new rows `GET /orders`, `GET /orders?limit=0`, `DELETE /orders` differ by design (Part 04 has no list); `OPTIONS /orders` now differs only in `Allow`. (7) The repeat runs (10 idle, 10 under eight busy loops) cover the seven files of the lab (71 tests each), all pass; `lab-a-tests-output.txt` runs with `--test-concurrency=1` so the order of the lines is the same in both runs. (8) Demo ports 3704 (Part 04), 3705 (Express) and 3706 (`small-limit`), free-checked; the raw request that declares 1000 bytes uses bash `/dev/tcp` with `read -t 3`. (9) The error layer's log row takes `tenantId` from `getContext()`; the unit tests set a context by hand, and the demo shows the same rows from both servers (level, message, code, status). `site` `npm test` not run (no convention changed).

- **D72** 5.2.12 is 380 prose words (target 380, ceiling 410), headings and version box included. Files as planned: `api-express/src/{orders/{repository,service,controller,router}.mts,health/router.mts,create-app.mts}`, `app.mts` shrunk to the `createExpressApp(options)` adapter, `api-express/test/{fake-repository.mts,repository.test.mts,service.test.mts,create-app.test.mts}`, `orders-router.test.mts` rebuilt on `createApp` over the fake (still 5 tests, same names where the claim holds; the oversize test is renamed "a body over the limit is 413: declared, chunked and by default"), README bullets. `package.json`, `src/`, `server/src`, `api-contract/*` and every other test file are unchanged: Lab A's suite ran unchanged and green. Counts as planned: `npm test` 656 to 669 (+13 = repository 4, service 3, create-app 6), `node --test server/test/` 287 unchanged, `node --test api-express/test/` 76, `npm run typecheck` 0. Deviations and findings: (1) **`createApp` enables `case sensitive routing` only, not `strict routing`** (D55 and the printed example of 5.2.7 enable both): 5.2.8's run (D68) left the trailing slash at 200 with `strict routing` on, and the installed router 2.3.0 `index.js` shows why `strict` cannot reach a mount: `use()` builds its layer with `strict: false` (line 414) and `strict: this.strict` is given only to routes the router declares itself (line 444), and `createApp` declares none; each router (orders, health) sets `strict: true, caseSensitive: true` itself, as the 5.1 router did. Adding `app.enable("strict routing")` survives all tests (a listed equivalent mutant). **The chapter review/fix pass should correct 5.2.7** (its `create-app.mts` listing and prose treat both settings as doing work; closed, not edited here). (2) The service takes the already decoded cursor: `listQuery` still decodes it (a malformed cursor stays 400 `INVALID_QUERY`, tested in Lab A), so the service only encodes the next one; the plan said it decodes and encodes. (3) The id check (O14) reads one entry, `repository.list(position - 1, 1)`, and compares its ref with the cursor's id; a position below 1 is refused as well. A forged well-formed cursor is 400 `INVALID_INPUT` "cursor does not match" through `mapError` (create-app test 6 and service test 2). It is a consistency check, not a signature (8.11), and a cursor page now scans the log twice. (4) New file `middleware/not-allowed.mts` (the `notAllowed` helper moved out of the router so the orders and health routers share it). (5) `AppDeps.logger` is required; `createExpressApp` passes `options.logger ?? silentLogger`; `bodyLimit` and `prefix` are `| undefined` so the adapter can pass an absent limit. The prefix rule is `/^(\/[\w.-]+)*$/` plus `"/"`: `""`, `"/"`, `"/v1"`, `"/api/v1"`, `"/v1.2"` pass; `"v1"`, `"/v1/"`, `"//"`, `"/v 1"` throw a `RangeError` naming the prefix. (6) R9 paid: create-app test 5 proves `HEAD /orders/export` runs the handler (the fake's `exportLines` counter is 1 after a HEAD) and pins `HEAD /orders/PO-1` 200 with no body and `OPTIONS /orders/PO-1` 405 `Allow: GET`. (7) Closed 5.2.11 printed live files this lab changes (`app.mts`, `orders/router.mts`, `orders-router.test.mts`): copies of the Lab A state are in `examples/5.2/chapter-state/lab-a-{app.mts,router.mts,orders-router.test.mts}.txt` and the 5.2.11 template points at them by path only (no word changed; both builders `--check` equal, both `check-blocks.mjs` pass). Closed Lab A scripts that read the live tree (`lab-a-differences.mts`, `probe-lab-a.sh`, `probe-lab-a-mutants.sh`, `probe-lab-a-survivor.sh`, `mutate.mjs`' default file list, `lab-a-manual-mutants.mjs`) no longer reproduce their saved outputs at this commit: each header says so, the saved outputs stay, and the Lab A table reproduces only from a `git archive` of the Lab A commit. Lab A's differences script still runs here: its output on the Lab B tree is byte-identical to the saved Lab A table (`lab-b-differences-output.txt`, two runs; `probe-lab-b.sh` diffs it), which is the strongest check that the restructure kept the answers. (8) Mutants (`probe-lab-b-mutants.sh`; the plan said about 45): 196 candidates (117 by operator class over the eight lab files with `MUTATE_FILES`, 79 hand-written in `lab-b-manual-mutants.mjs`), 30 skipped (28 type positions, 2 do not parse: the angle brackets of `Map<string, Positioned>` read as comparisons), 166 run: 121 killed by the Express contract suite, 34 killed only by a later stage (unit or other tests), 5 hung and ended by `timeout` (exit 124, none needed the `-k` kill: statements deleted from controller and `notAllowed` that answer), 6 survived, all equivalent with a reason (two on the id check's page size, the `.all` of `/orders/export` answered by the `:ref` route's `.all`, `errorHandler` before or after `notFound`, `strict routing` enabled, the `() => options.exportLines()` wrapper). Two saved runs, equal verdicts and reports; both saved reports first printed an older wording of one reason, so each was regenerated from its own saved verdicts (`*.txt.tsv`) after the wording was corrected (equal afterwards). The scratch run left 77 temporary folders in its own TMPDIR (killed and hung runs; Lab A left 190), none in /tmp. A first discovery pass (not saved) had 14 survivors: 6 are the equivalents above and 8 were untested inputs, each fixed by an assertion inside an existing test and no new test: a bad log line in the repository, `/health/` and `/HEALTH` and the prefixes `/v1.2` and `/my-api` in create-app, a chunked body over `bodyLimit` (only the parser's limit can stop it) and the default 1 MiB boundary (1,048,576 bytes reach the parser and are a 400 `BAD_JSON`, one more is 413) in orders-router. The Lab A survivor "cursor id replaced with x" now dies (`lab-b-survivor-output.txt`, two runs: the Express suite fails 2 tests, the service test 1). (9) Repeats: the six files of the lab (63 tests each: repository 4, service 3, create-app 6, orders-router 5, Express contract 24, Part 04 contract 21) 10 runs idle and 10 under eight busy loops on 4 CPUs, all pass; `lab-b-tests-output.txt` runs with `--test-concurrency=1`. (10) Demo `lab-b-demo.sh` (plan: `lab-b-demo.mts`): the process root `serve-express.mts` on 3707 (three orders, a list in two pages, a forged cursor 400, SIGTERM exit 0) and the app root, `createApp` twice in one process on 3708 (prefix `/v1`, three fake orders) and 3709 (no prefix, one order) with `lab-b-server.mts`, then a bad prefix at start; free-checked, two runs equal; no port is fixed in any test. `lab-b-cursor.mts` prints a forged well-formed cursor. (11) The lab's `accessLog` (5.1.12) logs `route.path` only, so with a prefix the label has no `/v1`; 5.2.8 states the label as `baseUrl` plus `route.path`: not run here, left to the review. (12) Not changed: GUIDE.md, `site/` (`npm test` not run: no convention changed), the closed sections.

- **D73** 5.2.13 is 220 prose words (target 230, ceiling 248), headings included. One example, `examples/5.2/clinic.mts` (cases a to e in one run; cut copies of the lab error handler and `validate`, no acme-orders edit), instead of the plan's separate probes; the plan's trail middleware is cited from 5.1.13, not re-run, and `res.send(err)` is named, not run. The layer peek prints `name/handle.length` from `app.router.stack` and is flagged internal.

- **D74** 5.2.14 is 130 prose words (target 130, ceiling 140), headings included; the section prints the starter and solution run, the exercise-mutant table and the six exercise boxes; the six solutions are full files in `examples/5.2/solutions/ex-*/` and the key (5.2.16) prints them with `@@code@@` and `@@slice@@` (the `=== solutions` marker is in `exercises-output.txt`). Files: `examples/5.2/exercises/{harness.mjs,lab.mts,run-all.sh,repeat.sh,probe-exercise-mutants.sh,exercise-mutants-report.mjs,manual-mutants.mjs,exercise-mutant-reasons.tsv,ex-{stack,params,typed,v2,collect,midstream}/}`. Deviations from the plan's entry: (1) exercise 2's 400 test is the check itself (`check-params.mjs`); the reader writes `refParams` and the `validate({ params })` wiring, not a test file. (2) exercise 3 is checked by the TypeScript compiler API on the reader's file (an unused `@ts-expect-error` is TS2578), plus a regex for the directive line, plus a run of `typedApp()` and `lieApp()`; `lieApp` shows the lie with `lines` as text (the plan's example field was not fixed). (3) exercise 6 is `provesMidstream(start)`, a test the reader writes and the check runs against eight apps (two correct, one logging 250 ms late; six broken), the shape of 5.1's `provesDrain`: finding from the first run, the client sees the cut BEFORE the error layer logs, so a test must wait for the row (bounded). (4) acme-orders is untouched: the exercises import its files through `exercises/lab.mts` (a re-export file, so imports stay under 90 characters); `SupplierOrder` is imported from `acme-orders/src/index.mts` by path because the package name does not resolve from `examples/` in `tsc` (it resolves at run time only inside acme-orders). (5) ex-collect's check gives the stub a getter-only `query` as Express has (Section 5.2.4), so an assignment fails there too; a first draft with a plain stub let the `defineProperty` mutant survive. Exercise mutants (`probe-exercise-mutants.sh`, twice, equal outputs): 153 listed, 15 skipped (does not parse or type position), 138 run (93 generated with the 5.2 generator's default classes, 45 hand-written); 121 killed, 1 hung, 16 survived = 88.4% killed or hung (target 85%, first run before two check fixes: 81%); the plan's "about 50" was exceeded because the generator emits one mutant per site and the six solutions have 93 of them; every survivor has a reason (bounds no check reads, cleanup only, two equivalents, one redundant guard). `exercises-repeat-output.txt` and `-load-output.txt`: each check passes 10 of 10 idle and under four CPU burners.
- **D75** 5.2.15 is 258 prose words (target 270, ceiling 292), headings included. Ten interview questions (the plan's ten topics, one title and one follow-up each) and nine quiz items, as 5.1.15 did: the section prints `examples/5.2/quiz/quiz.mts` and the nine questions; answers are lines of `examples/5.2/quiz/quiz-output.txt` (run twice, equal, `probe-quiz.sh`) and the explanations and interview-note drafts are in `examples/5.2/quiz-answers.md` for the 5.2.16 writer. The quiz uses the cut `validate` of `examples/5.2/validate-cut.mts` (item 6) and a three-argument handler passed `as never` (item 1, as 5.2.2). Item 7 uses `case sensitive routing` only; no item depends on app-level `strict routing` reaching a mount (D68, D72) or on a second `res.json` raising at the error handler (D69): item 9 uses a loose and a strict stub only. Item 8 asks the status for `use("v1", router)` (404). No glossary term.
- **D76** 5.2.16 is 1,410 prose words (plan 1,400, hard stop 1,450), built by `build-key.mjs` from `examples/5.2/key-template.md` only (the whole section is generated, as 5.1.16). Ten interview notes are 100 to 106 words by the D44 count (1,016); the nine quiz answers are one line each, the evidence blocks and solutions are printed from saved files. The cheat sheet says `case sensitive routing` reached the mount and app-level `strict routing` did not (D68, D72) and does not repeat 5.2.7; the chapter fix pass corrects 5.2.7. Further reading: pages fetched with status 200 on 2026-12-30 (`probe-reading.sh`, saved twice); expressjs.com and docs.nestjs.com are blocked, so they are named as recalled. A message in `check-collect.mjs` was shortened so the solution's check output prints within 90 characters; `run-all.sh` re-saved twice (identical), mutant results unchanged. No glossary term.

- **D77** (2026-12-30, Chapter 5.2 fix pass; the standing delegation took the review's recommended option for each "needs author decision" item: F-1 all five boxes, F-3 relabel, F-5 one sentence, F-6 prose.) All 20 findings of `reviews/chapter-5.2.md` fixed, none declined; the Resolution table is in that file. Every text fix is in `examples/5.2/templates/` or `examples/5.2/key-template.md` and the sections were rebuilt by `build-section.mjs` and `build-key.mjs` (`--check` equal for 5.1 and 5.2; closed 5.1 sections byte-identical). Chapter prose 5,976 words (was 5,653; cap 7,000); 5.2.16 stays at 1,410 (hard stop 1,450). Two sections pass their plan ceiling because the review's own fixes land there: 5.2.4 is 370 (ceiling 335: version box, the `.transform`/`.pipe`/`.default` sentence, the `NaN` clause, the "Not run" line) and 5.2.8 is 300 (ceiling 281: version box, the case-setting clause, the access-log sentence); 5.2.11 is 407 (ceiling 410). The review and the 1,050-word fix-pass budget allow this; no other section is over its ceiling.
- **D78** (correction of D55, D67 and D72, 2026-12-30; those entries are not rewritten) `createApp` of Section 5.2.7 (`examples/5.2/compose/create-app.mts`) no longer calls `app.enable("strict routing")`: the line was dead code (`router` 2.3.0 `index.js` line 414 builds a mount layer with `strict: false`, line 444 gives `this.strict` only to routes the router declares, and `createApp` declares none). It keeps `case sensitive routing`, with a two-line comment (the mount path is matched with this setting; routers carry their own strict and caseSensitive options). `prefix.mts` gained a fifth path, `/v1/ORDERS/A-1`, which answers 200 under all three settings, so a saved run shows that the case setting covers the mount path only (`prefix-output.txt`, `-run1` identical, `probe-prefix.sh`). Dependents re-run twice with outputs equal to the saved ones (`compose`, `real-vs-fake`, `no-socket`, `with-server.test.mts`, `no-server.test.mts`, `stub-lies.test.mts`, `clinic`, `bad-prefix`, `two-versions`, `shared-store`); 5.2.7 says it in one sentence, 5.2.8 gets the source reason in its version box, 5.2.12 says "Like Section 5.2.7's example it leaves `strict routing` off". Lab B's `m63` (`strict routing` added) mutant is unchanged and its reason stands.
- **D79** (correction of D71, 2026-12-30) Lab A's 20 survivors are four equivalents (`validate.mts` field declaration, `schemas.mts` rethrow, `app.mts:24` layer order, `known-errors.mts:8` passthrough), nine observable but untested, two default sizes and five cleanup lines; D71's "nine equivalent, four observable but untested" was wrong for five rows. The four `schemas.mts:22` mutants (`{0,3}`, `{1,4}`, `1 => 0`, `3 => 4`) keep the 400 and its code but change the message (`?limit=` answers `Too small: expected number to be >=1` under `{0,3}`, `?limit=1000` answers `Too big: expected number to be <=100` under `{1,4}`; the real schema says `limit must be a whole number` for both; checked with Zod 4.6.7 in a scratch file); the `router.mts:47` mutant (`byRef.size + 2`) changes which orders a hand-built cursor `{ createdAtMs: 1, ... }` selects (read from the code, not run). They were relabelled in `lab-a-mutant-reasons.tsv` and both saved reports regenerated from the saved verdicts (`mutants-report.mjs` on the `.tsv` files); no mutant was re-run and no test was added (`npm test` stays 656 after Lab A and 669 after Lab B). 5.2.11 says "four equivalents, nine untested inputs, two default sizes, five cleanup lines".
- **D80** (D45(b) applied to Chapter 5.2, 2026-12-30) 5.2.11 says the Lab A survivor and mutant commands read the live tree: they reproduce only from `git archive 586876d` (the Lab A commit) and print other results after Lab B. The headers of `probe-lab-a.sh`, `probe-lab-a-survivor.sh` (at HEAD it prints an empty `the line in router.mts:` and `mutant: pass 24 / fail 0` against the saved `fail 1`) and `probe-lab-a-mutants.sh` name that commit; `lab-a-differences.mts` is the exception: at HEAD it prints the same table as the saved Lab A output (checked again, `diff` empty), and its header now says so (it said the opposite). Its one 98-character line was re-wrapped.
- **D81** (correction of D69, 2026-12-30) D69's "a second `res.json` raised nothing" is wrong. In Express 5.3.0 a second `res.json({ b: 2 })` after `res.status(404).json({ a: 1 })` throws `ERR_HTTP_HEADERS_SENT` (as do `res.send("x")` and `res.set(...)`; `res.status(500)` does not), and 5.1.8's saved run is right. D69's test called `res.json(order)` with `order` undefined, and `res.json(undefined)` raises nothing. 5.2.3 now says "a handler that sends a header or a body anyway throws `ERR_HTTP_HEADERS_SENT`"; the key's cheat sheet says "body or header again", its checklist "never a second body" and note 4 "sends a body or header anyway throws" (word-neutral, 5.2.16 stays 1,410). The key's note 5 gained "under both settings" (the `status: 200` row is 500 with `NODE_ENV` unset and `production`), so it is 100 words by the D44 count, and four words were dropped from notes 4 and 10; the ten notes are 100 to 106. The reviewer's evidence is a probe of his own, not a saved run; the book states only what `headers-swallowed-output.txt` shows.
- **D82** (2026-12-30) F-6: 5.2.8 says an access log label can be `baseUrl` plus `route.path` and that Lab B's `accessLog` (Section 5.1.12) logs `route.path` alone, so a `/v1` and a `/v2` mount would share a label; the lab file and its tests are unchanged. F-1: `::: version` boxes in 5.2.2 (Express 5.3.0 and `router` 2.3.0 pick the handler by `fn.length`; Express 4.22.3 forwards no rejected promise), 5.2.3 (`finalhandler` 2.1.1, `body-parser` 2.4.0 line numbers), 5.2.4 (Express 5 `simple` default, `qs` 6.17.2 `arrayLimit` 20 and `parameterLimit` 1,000 from its README, `allowPrototypes: true`), 5.2.8 (`router` 2.3.0 lines 414 and 444), 5.2.10 (`listRoutes()`). F-4: the `.transform`, `.pipe`, `.default`, `z.NEVER` and `ctx.issues.push` sentences use Zod 4.6.7's typings (`node_modules/zod/v4/classic/schemas.d.ts` and `core/core.d.ts`: "a special constant with type `never`") and the saved `query-coerce` run; glossary rows added, plus "stub (test sense)" (F-11). F-8: 5.2.4 has a "Not run" line for `qs` `depth`, `strictDepth` and `throwOnLimitExceeded`. F-13: "the app's `env` setting, which starts as `NODE_ENV`". F-14: the second "a framework resolves them for you (Chapter 5.3)" removed from 5.2.12 (5.2.7 says it once, 5.2.10 forwards by name). F-15: the Lab B `m63` row prints "adds `app.enable("strict routing");`" (a `show` pair in `lab-b-manual-mutants.mjs`; the saved `.tsv` and `.txt` verdict files edited in that one cell, both reports regenerated, no mutant re-run). N-1 (six prose lines re-wrapped), N-2 ("output lines folded"), N-3 (content type compared, not printed), N-4 (each exercise box names its starter file).

## 2026-12-30: Chapter 5.3 plan (NestJS Architecture; approved automatically by standing delegation)

Plan: course/plans/chapter-5.3.md (Status: approved, automatic, 2026-12-30). Probes:
examples/5.3/plan-probes/ (Node.js 26.14.0, Nest 12.8.0, TypeScript 6.0.3, Express 5.3.0; the
tree at the end of Chapter 5.2: `npm test` 669, `server` 287). Sections: 5.3.01 why; 02 the
container by hand; 03 decorators, metadata and the build; 04 the Nest application; 05 custom
providers; 06 modules and encapsulation; 07 dynamic modules; 08 scopes and cycles; 09 lifecycle
hooks; 10 the testing module; 11 lab A; 12 lab B; 13 clinic; 14 exercises (6); 15 interview (10)
and quiz (9); 16 summary and key. The Part 05 decisions D1-D17, the 5.1 decisions D18-D45 and
the 5.2 decisions D46-D82 apply; the planner's recommendation was taken on every open point:

- **D83** 16 files with nine core sections (the Part plan had ten core and 17 files: the CLI and
  layout cluster is carried by 5.3.4), 6,600 planned prose words (the Part plan budget; about 650
  left for the fix pass under the 7,000 cap; key 1,400 with a hard stop at 1,450; non-key
  sections expected at 90 to 95% of target).
- **D84** Order: toy container (no decorator), decorators and the build, the Nest application,
  custom providers, modules, dynamic modules, scopes and cycles, hooks, testing module. Two
  probe facts correct earlier text without editing closed sections: a decorator under Node type
  stripping is `SyntaxError: Invalid or unexpected token` (the Part plan said
  `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, the code for a parameter property); 1.12.4's "use tsx or a
  bundler" is corrected in 5.3.3 (tsx boots but emits no `design:paramtypes` without the flags
  and then injects `undefined`); an interface import error is TS1484, not TS1272.
- **D85** Build: `tsc -p api-nest/tsconfig.build.json --noCheck` (explicit `rootDir: ".."`
  because TS 6 requires one; `rewriteRelativeImportExtensions`; `sourceMap`) because the
  non-relative `#lib/*.mts` imports make a checked emit exit 2 (TS2877, 22 lines) while still
  emitting; `typecheck` is the `noEmit` project; tests run from
  `api-nest/dist/api-nest/**/*.test.mjs` with `--enable-source-maps`; `build:nest` cleans `dist`
  first; no `.gitignore` change (`dist/` already ignores it).
- **D86** Nest examples run through `scripts/run-nest-example.mjs` over
  `examples/tsconfig.nest.build.json`; `examples/tsconfig.nest.json` is typechecked by a third
  entry in `scripts/typecheck-examples.mjs`; `"5.3/**"` is excluded from `examples/tsconfig.json`;
  Nest packages go into the root `package.json` devDependencies (added by the 5.3.3 writer);
  one GUIDE.md paragraph and one CLAUDE.md file-map line (the author may veto).
- **D87** Lab split: Lab A = tokens, `CONFIG` and `LOGGER` providers, static `CoreModule`, owning
  `StoreModule`, `OrdersService`, tests through the testing module; Lab B = `CoreModule.forRoot`
  (global, dynamic), `StoreModule.forRoot` (owning or borrowed), `HealthController`,
  `StartupLog`, hook and scope tests, `createNestHost` under `startApp`, `serve-nest.mts`.
- **D88** Test target +30 (Lab A 14, Lab B 16): `npm test` is two summaries, 669 plus
  `test:nest` 30, about 699; `server` 287 and `api-express` 76 unchanged. Replaces the Part plan's
  +24 (computed from the pre-5.1 baseline 569); every later target moves by the same difference.
- **D89** Ownership: `StoreModule.forRoot({ store })` borrows the store `startApp` opened and
  never closes it; the owning form opens it from `DATA_DIR` and closes it in `onModuleDestroy`.
  `startApp` does not call `app.close()` (probe 12), so `serve-nest.mts` passes an `extraSteps`
  entry; 5.10 owns the order against the coordinator.
- **D90** Examples and tests create Nest apps with `{ logger: false, abortOnError: false }`:
  with the default, errors from `create` and `app.get()` are logged and the process exits 1
  instead of throwing (probes 02g, 05b). The clinic shows the default.
- **D91** Mutation tooling: `examples/5.2/mutate.mjs` is copied with a new file list; its parse
  check accepts decorated files (probe 11); a mutant that only breaks the build is "build error,
  skipped".
- **D92** The CLI scaffold is run once in `mktemp -d` and removed; its `@nestjs/observe` wiring
  (a hosted service) is read and named, never installed; the scaffold's `AGENTS.md` and
  `CLAUDE.md` are listed, not used.
- **D93** Lifecycle tests assert phases, not order within a phase (not a documented contract);
  Nest loads `reflect-metadata` itself (probe 01e), so lab entry points do not import it; no
  re-pin of the Nest set (D11 unused: `latest` is still 12.8.0 on 2026-12-30).

- **D94** (2026-12-30, Section 5.3.1) The 5.3 builders are copies of the 5.2 ones with the 16 plan file names; `check-blocks.mjs` reads `examples/5.3` only for saved lines (plus chapter-state folders of 5.1 to 5.3 for earlier-lab copies), so a section that quotes a 5.2 output must add that root. The chapter version box is backed by `examples/5.3/probe-versions.sh`, which installs the Nest packages in a removed temp folder (the repository gets them in 5.3.3, D86). The scenario omits the plan's 'a test that swaps the store edits an import': Chapter 5.2's `createApp` already takes the repository as a parameter, so the claim would be false for the app the reader knows.
- **D95** (2026-12-30, Section 5.3.2) The toy container takes a class as token and a class as provider, with dependencies in a static `inject` array (no decorator, no parameter property); it also detects a cycle by its resolving path, so `toy-fails.mts` shows both failures in the toy's own words (plan said cycles are not run here; the toy's loop is two lines and real cycles stay in 5.3.8). A cycle needs `A.inject` assigned after both classes exist, because a class-typed `static inject = [B]` evaluated before `B` exists would read `B` before it exists (an inference, not run here; 5.3.8 runs the real failure). The section does not re-quote 5.2.7's shared-store run.
- **D96** (2026-12-30, Section 5.3.3) D86 followed: the six packages were added to the ROOT `package.json` devDependencies with `--save-exact` (`@nestjs/common`, `core`, `platform-express`, `testing` 12.8.0, `reflect-metadata` 0.2.2, `rxjs` 7.8.2); `npm install` added 29 packages and changed none (lockfile: 438 lines added, 2 removed: `tslib` lost `"optional": true` because Nest now needs it). `scripts/run-nest-example.mjs`, `examples/tsconfig.nest.json` (also excludes `*/configs/**`), `examples/tsconfig.nest.build.json` (adds `sourceMap`), the third `typecheck-examples` entry, `"5.3/**"` in `examples/tsconfig.json` `exclude` (5.3.2's toy files are now checked by the Nest config: same options plus the two decorator flags), one CLAUDE.md line and one GUIDE.md paragraph. Runs: Node 26.14.0 gives `SyntaxError: Invalid or unexpected token` for a decorated file and `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` for a parameter property; `tsx` 4.23.15 with the root `tsconfig.json` (JSX only) fails with `TypeError ... (reading 'value')`, with `examples/tsconfig.nest.json` boots, answers 500 (`reading 'greet'`) and `design:paramtypes` is `undefined`, with `@Inject` answers 200; `tsc` without the options gives TS1241 and TS1270; an emit config with no `rootDir` gives TS5011 (with `noEmit` only TS6059, and that config emits next to its source, so `probe-decorators.sh` deletes the stray file). 1.12.4 is NOT edited (plan D84): the section corrects its "use tsx or a bundler" in one sentence. Plan facts not re-run here and so not quoted: TS1484 and `import type` giving `Function` (5.3.4 and the clinic), TS5052, the `.cts` CommonJS run, and the TS2877 count of the `rootDir ..` layout (Lab A; `--noCheck` was run only on `hello-app`, exit 0). The app is one file (`hello-app.mts`), not the plan probe's three; `broken/decorated.mts` is a four-line file, not the app, because the rule is that a failing command runs a file under `broken/`; node error output is filtered to the `@` line and the `SyntaxError` line (the path line is left out).
- **D97** (2026-12-30, Section 5.3.4) The failing examples `notifier-fails.mts` and `abort-default.mts` live in `examples/5.3/`, not `broken/`: they type-check and fail only at run time, and the Nest runner compiles only the non-`broken` files. The interface-typed error text of 12.8.0 reads `... Notifier (?). Please make sure that the argument at index [0] is available in the current module.` (the plan's probe showed the same; its `argument Object` wording belongs to the `import type` class case, 5.3.3 probe P2b). The scaffold has no `engines` field (the plan's `engines.node >= 20` is `@nestjs/core`'s). The scaffold is printed by `probe-nest-application.sh` (run in `mktemp -d`, removed; `AGENTS.md` is data, not followed: it asks agents to prompt the user to sign up to a hosted service, nothing was installed or signed up, D92).
- **D98** (2026-12-30, Section 5.3.5) The section runs four new examples (`custom-providers.mts`, `async-provider.mts`, `token-kinds.mts`, `token-errors.mts`) instead of the plan's `custom-providers.mts`, `async-provider.mts` and `loader-provider.mts`: the cut loader (`loader-provider.mts`) is left to Lab A (5.3.11), which uses the real `loadConfig`, to stay within 390 words; `inject` on a `useFactory` is run with a `RATE` symbol provider instead. The plan's `COPY`/`ALIAS` contrast is run with a construction counter (`built: 2 same: false` against `built: 1 same: true`). Added runs: two apps sharing one `useValue` object (`same object: true`) against `useClass` (`false`); string tokens collide silently (`from lib B` wins) while two `Symbol("CACHE")` do not; a mistyped string token and a forgotten symbol provider (`... the argument "CHACHE"` and `... the argument Symbol(AUDIT) ...`, wrapped for width by the example); `@Optional()` hiding the same typo (`cache: undefined`). The plan's required `AUDIT` string-token error is not run separately (the `CHACHE` typo shows the string form). `useExisting`/`useFactory` with `{ token, optional: true }` and `scope` stay named, not run. The 5.3.5 `built` counter in `custom-providers.mts` is reset before each of the two contrast runs because the earlier `useExisting` form had already built `English` once.
- **D99** (2026-12-30, Section 5.3.6) Three differences from the plan. (1) The plan's P4 said `ModuleRef.get(Prices)` ignores encapsulation by default; the saved run of `module-ref.mts` shows an **injected** `ModuleRef` (in a provider of the root module) is **strict by default** (`Nest could not find Prices element ...`) and `{ strict: false }` finds the provider; `app.get(Prices)` is not strict and `app.get(Prices, { strict: true })` fails, as in P4. P4's `ModuleRef` was got from `app.get(ModuleRef)`, which is the one that answered 42; the section teaches the injected one and says so in its `::: version` box. (2) The plan's `feature-layout.sh` (a `find` of the Lab A folders) is not written: those folders do not exist until Section 5.3.11; the feature-module idea is shown by `feature-module.mts` (a module with a controller served over HTTP on port 0, `Prices built: 1` for a module imported twice). (3) The five wirings are `encapsulation.mts` with a printed outcome per boot (error text cut to its first line and wrapped); `probe-modules.sh` runs the three examples twice, identical. 390 prose words (target 400, ceiling 432). Not run: `forwardRef` between modules, exporting a provider token object.
- **D100** (2026-12-30, Section 5.3.7) Four differences from the plan. (1) The plan named `dynamic-register.mts`, `configurable-module.mts` and `core-module-preview.mts`; the section runs `dynamic-register.mts` (hand-written `register`: `a/b built 2 same false`, equal options `built 2`, one object imported twice `built 1 same true`), `async-options.mts` (hand-written `forRootAsync` with `imports`, `inject` and an awaiting factory), `configurable-module.mts` (the builder: statics `forRoot, forRootAsync`, `setExtras` `isGlobal` gives `global: true`, `forRoot` keys `module, providers, global`) and `dynamic-fails.mts`; `core-module-preview.mts` is left out (Lab B, 5.3.12, writes `CoreModule.forRoot`). (2) The broken run imports the builder's class instead of calling `forRoot`: Nest says `Nest can't resolve dependencies of the StoreService (?)` ... `argument "CONFIGURABLE_MODULE_OPTIONS[id]" at index [0] is available in the StoreModule module`; the token's name ends in a random 21-character hex id, so `dynamic-fails.mts` replaces it with `[id]` (a normalisation the section says). (3) The plan's `forRootAsync` probe was the builder's; the hand-written one with `imports` and `inject` is new (run). (4) The `forRoot`/`register`/`forFeature` naming is said to be a convention, recalled, not run. `probe-dynamic-modules.sh` runs the four examples twice, identical. 332 prose words (target 360, ceiling 389). Not run: `setFactoryMethodName`, `forFeature`.
- **D101** (2026-12-30, Section 5.3.8) Differences from the plan. (1) Examples are `scopes.mts` (DEFAULT, REQUEST with bubbling and TRANSIENT over three HTTP requests on port 0: `shared 1, controller 1` before and after; REQUEST `perRequest 0, consumer 0, controller 0` at boot then `3, 3, 3`; TRANSIENT `transient 2`, not shared), `context-id.mts` (`get()` refuses; same id same instance, other id another; 3 resolves, 2 built), `cycle-class.mts` and `cycle-fixes.mts`; the plan's `broken/cycle-class.mts` and `cycle-token.mts` live in `examples/5.3/` (D97: they type-check; the runner compiles only non-`broken` files). `cycle-class.mts` catches the `ReferenceError` inside a function and prints its name and message, so no path or stack is printed; it runs class-typed parameters with and without `forwardRef`: both give `ReferenceError: Cannot access 'Invoices' before initialization` (the plan said only that `forwardRef` needs interface or token parameters; the run shows class-typed plus `forwardRef` still fails). The cause (metadata names the class before it exists) is worded "fits", as the failing line was not printed. (2) `cycle-fixes.mts` runs the token cycle (Nest's `A circular dependency has been detected inside "Orders"` ... `forwardRef()`, cut before "Note that" and wrapped), `forwardRef` on interface-typed parameters (boots) and a third provider (boots); the plan's `Invoices.total() via Orders: 30` output is not quoted. (3) 5.3.2's guess about a class-typed `static inject = [B]` is not run (TypeScript rejects use-before-declaration of the class in a static initializer, an inference, not run); the real class-typed cycle is the Nest one. `probe-scopes.sh` runs the four examples twice, identical. 377 prose words (target 400, ceiling 432). Not run: `durable`, `ContextIdStrategy`, `registerRequestByContextId`, `@Inject(REQUEST)`, `getByRequest`.
- **D102** (2026-12-30, Section 5.3.9) Differences from the plan. (1) Examples are `lifecycle.mts`, `constructor-vs-hook.mts`, `failing-init.mts`, `shutdown-signal.mts` with its child `shutdown-child.mts`; the plan's `shutdown-signal.sh` is a Node driver run through the Nest runner (it spawns the compiled child by `process.execPath`, signals by pid, 10 s guard), and it also runs the broken case (no `enableShutdownHooks`). (2) D93 applied: `lifecycle.mts` prints each hook name once with a count (`x2`), not the within-phase order of providers; `failing-init.mts` prints sorted names. The plan's P8 order (`B, A, C`) is not quoted. (3) The child ends with `code null, signal SIGTERM` as Node sees it; 143 is the shell's report (cross-referenced to 4.11.7, not run here). (4) `constructor-vs-hook.mts` gates the constructor's connection on a promise released after the printout, so no timing decides the result. (5) A throwing `onModuleInit` did not stop the other provider's `onModuleInit`, and `close()` ran both destroy hooks. Not run: `useProcessExit`, hooks on REQUEST-scoped providers, a hook that never resolves, a throwing destroy hook, the lab's `extraSteps` closing step (Lab B, 5.3.12). 309 prose words (target 330, ceiling 356).
- **D103** (2026-12-30, Section 5.3.10) Differences from the plan. (1) The plan's `testing-override.mts`, `testing-app.mts` and the P9 `STORE` service are one node:test file `testing-module.mts` over a `CLOCK` token (a fixed clock, as 5.3.2 did by hand), with `testing-missing.mts` (missing provider, an override of an unprovided token, the compiled module's missing `overrideProvider`, `useMocker`, hooks with and without an override) and `real-store-leak.mts` (the only run with a real `FileStore`, in a `mkdtempSync` folder removed in `test.after`). (2) New findings from runs: an override of a token nobody provides compiles silently; `overrideProvider` is `undefined` on the compiled module, so override-after-compile cannot be written (not a type-error run); an overridden provider's real hooks do not run, a real one's do. (3) The plan's `listen(0)` is `app.listen(0, "127.0.0.1")` on the application; 'init() is needed before requests' is not claimed (not run without init). (4) The printed commands pipe through `sed`/`grep` (durations and noise stripped; line-continued to stay within 90 columns); the leak test failing is the broken run. (5) The 5.3.9 sentence that `overrideProvider` runs no real hook is now run. `useMocker` kept to one run (the plan's trim option 4 not needed). Not run: `overrideModule`, `overrideGuard`, `overridePipe`, `overrideFilter`, `supertest`, `resolve()` of a scoped provider. 328 prose words (target 340, ceiling 367).

- **D104** (2026-12-30, Section 5.3.11) Differences from the plan, all from runs. (1) Packages: declared in `acme-orders/package.json` (five dependencies, `@nestjs/testing` a devDependency, `--save-exact`; the root keeps its own copies from D96); the lockfile gained 29 `node_modules/` entries and changed one (`tslib` lost `dev` and `optional`), 418 lines changed in the lockfile and, with `package.json`, 425 insertions and 5 deletions. The plan's "dry-run adds 30" is not quoted: a dry run in a folder with no `node_modules` lists 201 packages, so the section quotes the diff against 39669a6. (2) TS2877: 21 lines, not 22; both the checked and the `--noCheck` emit write 78 files (the checked one exits 2, the other 0, one error code only). (3) `tsx`: under the root tsconfig it stops at the first parameter decorator (esbuild: "Parameter decorators only work when experimental decorators are enabled"), loudly; the silent `undefined` the plan feared needs `--tsconfig api-nest/tsconfig.json`: then three tests pass and only the metadata guard fails. (4) Plan probe P13 is half right: `stripTypeScriptTypes` accepts a decorated file, but 5.2's `node --check` on its output rejects decorators (V8), so the first run skipped 53 of 73 candidates as "does not parse". `examples/5.3/mutate.mjs` and `lab-a-manual-mutants.mjs` therefore check the strip only, and a mutant that parses but does not compile is "build error" by `tsc`'s exit code (one: `experimentalDecorators` removed, exit 2). The copy also treats a multi-line union `type` as a type position (two candidates skipped). (5) Mutants: 74 candidates (26 generated, 48 hand-written) instead of about 45; 9 skipped (6 do not parse: the `<` and `>` of generics, 2 type positions, 1 build error), 65 run: 48 died in the module's own test file, 3 only in another, 1 hung (a factory that never settles with a live timer: `timeout` exit 124, the `-k` kill not needed; the killed run left one temporary folder in the scratch TMPDIR, because its `t.after` never ran), 13 survived; two runs gave identical verdicts. The plan said removing `@Injectable()` "must die": it survived for `OrderParser` and `OrdersService` (all 14 tests pass; the `@Inject` decorators make `tsc` emit the metadata anyway); `emitDecoratorMetadata` off died. (6) Survivor labels follow the 5.2 rule: `probe-lab-a-survivors.sh` runs 7 inputs the tests lack against each survivor and the typecheck: 9 differ (a slow `close()`, own-key order, the token description in an error, the default stdout sink, the `__injectable__` metadata, the stack's file under source maps), 4 behave alike on every input tried (`app.module.mts` imports that `OrdersModule` repeats, the last or only field declaration) and are not called equivalent; `npm run typecheck` rejects 9 of the 13 (TS2339 for a deleted field; TS6133 where the mutant leaves an import unused), the other 4 pass it. (7) Tests: 14 as planned; `orders-service.test.mts` adds a `Consumer` provider so that a missing `exports` entry fails to compile (without it `get(OrdersService)` would not depend on `exports`: reasoned from the non-strict `get`, no mutant run without the consumer), `helpers.mts` is a non-test file, and `app-module.test.mts` imports `reflect-metadata` for the `Reflect.getMetadata` type only (D93 still holds for entry points). `npm test` ends with `test:nest`, so its output holds two summaries, 669 and 14. (8) `build:nest` cleans with `node --eval "fs.rmSync(...)"`; the stale-output run shows a planted `stale.test.mjs` is gone and the count stays 14. The scripts are shown through `npm pkg get ... | fold`, since their lines exceed 90 characters. (9) The demo needs HTTP, which Lab A lacks: `examples/5.3/lab-a-demo-server.mjs` is glue over the compiled `dist` (plain JS, outside the type-check, not part of acme-orders; it loads `@nestjs/core` through `createRequire` from acme-orders so that one copy is used), ports 3713 to 3715. (10) The README gets one bullet; no chapter-state copy was needed (no closed template prints `package.json` or the README). 437 prose words (target 440, ceiling 475).

- **D105** (2026-12-30, Section 5.3.12) Differences from the plan. (1) `test:nest` has 34 tests, not 30: the plan counted Lab A's four `providers.test.mts` tests twice; they are replaced by core and store module tests, and extra tests (slow `init()`, default timeouts, flags and env, crash exit 1, `Marker` phases) kill first-pass survivors. (2) Both `CoreModule` and `StoreModule` are global and `OrdersModule` has no imports. (3) The close is a non-exported `StoreCloser` provider, not a module-class hook, so a borrowed store is never closed (D89). (4) `StartupLog` receives signal `null` from `startApp`'s stop. (5) `checkIntervalMs` is not applied to Nest. (6) Lab A's `config.provider.mts`, `logger.provider.mts` and `providers.test.mts` are deleted with `git rm`; 5.3.11 prints them, so `examples/5.3/chapter-state/` holds byte copies and its template is retargeted by path only (generated file identical). `examples/5.3/check-blocks.mjs` accepts a `// file:` block whose path no longer exists if its body equals a chapter-state copy. (7) `serve-nest.mts` adds an `extraSteps` step `nest`, because `startApp` never calls `app.close()`; the process exits 0 where 5.3.9's child ended `code null, signal SIGTERM`.
- **D106** (2026-12-30, Section 5.3.12) Mutants. 136 candidates (generated plus 75 hand-written, 8 of them Lab A's survivors retried), not about 55; 12 skipped, 124 run: 109 killed, 2 hung (exit 124 through `timeout -k`), 13 survived, two identical saved runs. The 13: field declarations deleted (`store.module.mts:23`, `startup-log.service.mts:12`, `orders.service.mts:18-20`; the typecheck kills them), `@Injectable()` removed (four classes; only the `__injectable__` metadata differs), token names (`CONFIGX`, `LOGGERX`), `sourceMap` (first stack frame `.mjs`), and `serve-nest.mts:37` `await`, which no input tried tells apart and is not called equivalent. Hung runs leave two temporary folders in the scratch TMPDIR. Earlier passes (18 and 8 survivors) were not saved; their survivors became tests.
- **D107** (2026-12-30, Section 5.3.12) Lab A scripts that read the live `api-nest` tree (`lab-a-demo.sh`, `probe-lab-a*.sh`, the Lab A mutant scripts) no longer run on the Lab B tree; their saved outputs are untouched. The Lab B probes read the live tree and save their own outputs.

- **D108** (2026-12-30, Section 5.3.13) Differences from the plan. (1) One program `examples/5.3/clinic.mts` (with `clinic-clock.mts` for the `import type` case) runs all five symptoms in order and prints each; the default-`abortOnError` case (d) runs the same file again as a child process with an `abort` argument, because the exit cannot be caught in-process. (2) Case (c) is the class-typed cycle with `forwardRef` on one side only; the run of 5.3.8 (`cycle-class.mts`) holds the both-sided `forwardRef` result. (3) Case (b) is shown through the Nest build (parameter `undefined`); the `tsx` 500 is cited to Section 5.3.3, not re-run. (4) `examples/tsconfig.nest.json` now excludes `5.3/lab-b-differences.mts`: Lab B's file imports acme-orders sources outside `rootDir` and is run by plain `node`, and without the exclusion every `run-nest-example.mjs` build failed with TS6059 and emitted stray `.mjs` files into acme-orders (removed). (5) No glossary row: the section defines no new term.
- **D109** (2026-12-30, Section 5.3.14) Exercise machinery. The six exercises live in `examples/5.3/exercises/ex-<name>/` (starter, `check-<name>.mts`, and `given.mts` for ex-tokens) with solutions in `examples/5.3/solutions/ex-<name>/`; Nest decorators need the build (Section 5.3.3), so `run-all.sh` and `repeat.sh` compile `examples/5.3` once with `tsc -p examples/tsconfig.nest.build.json` and run the compiled checks (`harness.mts` loads the starter, or the solution when `SOLUTION=1`, from the same compiled tree). Starters type-check, so the existing `typecheck:examples` gate covers them. Differences from the plan: exercise 1 predicts `design:paramtypes` and the failing apps against a frozen `given.mts`, and the fix is a second class (`Notifier`) in the starter; exercise 5 uses `observe(fail)` returning `{ rejected, init, close }`, run with `fail` true and false so a constant answer fails.
- **D110** (2026-12-30, Section 5.3.14) Mutant probe. `probe-exercise-mutants.sh` copies 5.2's: generator candidates (`../mutate.mjs`) plus 50 hand-written mutants (`manual-mutants.mjs`), run in a scratch copy, each built with `tsc --noCheck` (a build error skips the mutant), the check run under `timeout -k 3 15`. New verdict `typed`: a mutant the check does not kill but `tsc -p examples/tsconfig.nest.json` refuses (13: deleted field declarations and `this.x = x` lines); the report counts it killed and prints it apart. Result: 137 candidates, 14 skipped, 123 run, 97 killed by a check, 13 by the type check only, 1 hung, 12 survived (90%; the plan asked 85%), identical in two runs. Survivors are cleanup-only, equivalent, or gaps by design (`exercise-mutant-reasons.tsv`).
- **D111** (2026-12-30, Section 5.3.14) Not done: the plan's "Every solution is full in the key" is for 5.3.16 to print from `examples/5.3/solutions/`. A grep for taught APIs was not run as a script; each API used (`Test.createTestingModule`, `overrideProvider`, `ConfigurableModuleBuilder`, `forRootAsync`, `Scope`, `forwardRef`, `init`, `close`, `design:paramtypes`) is run in an earlier 5.3 section. No glossary row: the section defines no new term.

- **D112** (2026-12-30, Section 5.3.15) Quiz and interview machinery as 5.2.15 (D75): ten interview questions (title and follow-up each, no answers), nine quiz items run as one program `examples/5.3/quiz/quiz.mts` through `run-nest-example.mjs` (two runs identical, `probe-quiz.sh`). Differences from the plan list: item 3 is a non-exported provider (the plan's interface-typed `design:paramtypes` is item 1; the plan's "which error a class-typed cycle gives first" is item 7, `ReferenceError` at class definition, not a Nest error), item 5 counts REQUEST constructions under a controller over HTTP on port 0, items 8 and 9 use a plain `HookedApp`. Parameter properties are not used (`erasableSyntaxOnly`). Answers and the question numbers the key must cover are in `examples/5.3/quiz-answers.md`. No glossary term.

- **D113** (2026-12-30, Section 5.3.16) Key machinery as 5.2.16: `examples/5.3/key-template.md` feeds `build-key.mjs`; quiz answers are the saved `quiz-output.txt` plus one sentence each; the six solutions are printed from `examples/5.3/solutions/` with `@@slice` of `exercises-output.txt`; the interview notes carry an evidence block of `grep -E`/`sed -n` lines over saved outputs. No example was re-run. Differences from the plan: the cheat sheet has 16 lines and a three-bullet checklist; "Obligations paid" is two lines naming the sections; the Nest docs pages are named as recalled (403 here), the five fetched pages are listed by `probe-reading.sh` (200, run twice, identical); one `::: version` box (Nest 12.8.0 `latest`, 11.2.16 `legacy`).
- **D114** (2026-12-30, Section 5.3.16) Budget. The key is 1,436 prose words (hard stop 1,450); ten notes of 100 to 105 words by the D44 count are about 1,015 of them, so the summary, checklist and further reading were cut to fit. Chapter 5.3 totals 6,458 prose words, 58 above the 6,400 warning threshold and 542 under the 7,000 cap; the review's fix pass has that room and no more.

- **D115** (2026-12-30, Chapter 5.3 review fixes) F-5 at the reviewer's recommendation: no plan change; 5.3.3 and key note 3 say "SWC is Chapter 5.10's / is named in Chapter 5.10; `nest build` is not run here", so no chapter promises the Nest CLI build.
- **D116** (2026-12-30, Chapter 5.3 review fixes) F-6(c) at the recommendation: Section 1.12.4 (closed, D84; not a generated file) gets the clause "(Section 5.3.3 qualifies this)" after "use tsx or a bundler for them", and nothing else changes there. F-6(a) and (b) are in 5.3.3: the `tsx` start-then-500 claim names "the two options"; "holds for `tsx` only when every parameter carries `@Inject` (a bundler was not run)".
- **D117** (2026-12-30, Chapter 5.3 review fixes) F-9 at the recommendation: cite the source (`injector/container.js` 29-36) and the typings option `moduleIdGeneratorAlgorithm: 'deep-hash'` ("typings; not run"), name older behaviour as recalled; no new run of `deep-hash`. The glossary row `dynamic module` and key note 6 carry the same cause.
- **D118** (2026-12-30, Chapter 5.3 review fixes) F-4 at the recommendation: one sentence at the head of 5.3.11's Step 7 says the commands print Lab A's state and must be run from `git archive 55c1339 acme-orders`; the three Lab A scripts are not repointed at `chapter-state` copies (D107 stands).
- **D119** (2026-12-30, Chapter 5.3 review fixes) New saved probes, each run twice with equal outputs, by `examples/5.3/probe-review-fixes.sh`: `injectable-probe.mts` (a class with a no-op decorator and no `@Injectable()` has `design:paramtypes` `["Clock"]`, no `__injectable__`, and gets the shared `Clock`; F-1), `listen-probe.mts` (`listen()` without `init()` runs `onModuleInit,onApplicationBootstrap`; F-2), `no-rootdir-output.txt` (TS5011, exit 2, `hello-app.mjs` still written beside its source; F-7; the reviewer's 59-file layout came from the build config, this saved one is the section's own config, so the text says "in another layout" and cites it), `cycle-cjs/cycle.cts` with `configs/tsconfig.cycle-cjs.json` (a CommonJS emit gives the same `ReferenceError`; F-8). The two-file cycle claim of the review is not made in the book: no saved run shows it.
- **D120** (2026-12-30, Chapter 5.3 review fixes) Remaining findings fixed as the review words them, with these choices: F-13 adds 4.2.15, 4.11.2, 4.11.12, 5.2.6 and 5.2.9 to the prerequisites but not Chapter 4.5 (no section of 5.3 cites it); N-4's two optional source cites were added to the 5.3.4 version box and to 5.3.3 (`common/index.js:7`); the glossary rows `@Injectable()`, `lifecycle hooks`, `dynamic module`, `circular dependency (Nest sense)` and `tsc emit` carry the corrected claims. No finding declined. Key 5.3.16 is 1,440 prose words (hard stop 1,450); Chapter 5.3 is 6,667.
- **D121** (2026-12-30, Chapter 5.4 plan) 16 files and nine core sections as in the Part plan (controllers and routes; parameters and request objects; status codes, headers and return values; streaming a response; DTOs and the three shapes; validation with Standard Schema; validation with class-validator and the trade-off; built-in pipes and the error shape; serialization on the way out), 6,200 planned prose words (6,210 by the section table: non-key 4,810 expected at 90 to 95%, key 1,400 with a hard stop at 1,450, about 650 left for the fix pass; the chapter must land at or below 6,300 before review).
- **D122** (2026-12-30, Chapter 5.4 plan) Nest 12.8.0 ships `StandardSchemaValidationPipe` (and `StandardSchemaSerializerInterceptor`) in `@nestjs/common` (source and probe 05), so the lab uses the built-in pipe and writes no pipe; a custom pipe is Chapter 5.5's.
- **D123** (2026-12-30, Chapter 5.4 plan) Binding is per parameter (`@Body({ schema, pipes })`). A schema option with no pipe validates nothing (probe: a bad body answered 201), so `binding.test.mts` reads `ROUTE_ARGS_METADATA` and fails when a parameter has a schema and no pipe. A controller-level `@UsePipes(new StandardSchemaValidationPipe())` also worked in the probe (with the schema option kept on each parameter); it is named and left to 5.5 with the global bindings.
- **D124** (2026-12-30, Chapter 5.4 plan) The contract's error shape comes from a `coded(code)` factory around the built-in pipe's `exceptionFactory` (the factory receives issues only, so there is one pipe instance per place: body `INVALID_ORDER`, query `INVALID_QUERY`); `NotFoundException({ error: { code: "NOT_FOUND" } })` sends its object verbatim; every other failure keeps Nest's default shape until the 5.5 filter.
- **D125** (2026-12-30, Chapter 5.4 plan) The lab imports `orderBody`, `listQuery`, the core service and the repository from `api-express` (framework-free, already tested in 5.2) instead of copying them; `orders.dto.mts` re-exports and types them; `order-parser.mts` is deleted and 5.3.11's printed state is kept in a chapter-state folder (the D105 pattern). The alternative (a copy) would fork the wire shape.
- **D126** (2026-12-30, Chapter 5.4 plan) Express settings (`case sensitive routing`, `strict routing`, `x-powered-by`, `etag`) are set on an `express()` passed to `new ExpressAdapter(...)`: set after `NestFactory.create` they have no effect on Nest's routes (probe 12: `/Things/a` and `/things/a/` stayed 200; set before, both 404). The body limit uses `bodyParser: false` and `app.useBodyParser("json", { limit })` (probe 13: 120,000 bytes 413 by default, 201 under a 1 MiB limit).
- **D127** (2026-12-30, Chapter 5.4 plan) The shared suite against the Nest controller passes 11 of 24 cases; the other 13 need the 5.5 pipeline (four 405 `Allow` cases, BAD_JSON, the 413 shape, the declared-length answer, BAD_URL, the failing store's 500, the unknown-path and trailing-slash 404 shapes, two request-id cases). `ApiFeatures` gains `pipeline?: boolean`; with `false` those 13 cases are `skip`ped with a reason; the Express and server callers do not pass it, so their counts do not move (45 contract cases passed before and after in the prototype). The Part plan's "suite against the Nest app" becomes 11 passing and 13 skipped, and 5.5 removes the flag.
- **D128** (2026-12-30, Chapter 5.4 plan) `create` states `@HttpCode(HttpStatus.CREATED)` although 201 is `@Post`'s default (the lab arc names `HttpCode`; no lab route needs another code); the mutant that removes it is documented as equivalent with a run on `POST`. The Parse pipes of the lab arc row are taught in 5.4.9 with runs and compared with the Zod `limit` schema, because the lab's only path parameter (`ref`) is a free string.
- **D129** (2026-12-30, Chapter 5.4 plan) The lab's export returns `new StreamableFile(lines, { type: "application/x-ndjson" })`. Nest 12.8.0 also streams a bare `Readable` (not serialized as `{}`) and async generators (objects give NDJSON, strings `text/plain`, Buffers `application/octet-stream`) with no `StreamableFile` (source `router-response-controller.js` and `streaming-body.js`, probe 04b); this is shown in 5.4.5's `::: version` box and is not used in the lab.
- **D130** (2026-12-30, Chapter 5.4 plan) The class-validator and class-transformer comparison, and the one `@nestjs/mapped-types` run, live in `examples/5.4/` only; the three packages (0.15.1, 0.5.1, 12.0.2, `--save-exact`) are added to the root `package.json` devDependencies by the 5.4.8 writer (the first section that runs them) and never to `acme-orders`. The install next to Nest 12.8.0 printed no peer warning; both libraries are CommonJS and their named imports work from ESM.
- **D131** (2026-12-30, Chapter 5.4 plan) Serialization on the way out (5.4.10) is run in `examples/5.4/` only; the lab's responses are already shaped by the core's projection (`{ ref }`, the list items), so it adds no interceptor.
- **D132** (2026-12-30, Chapter 5.4 plan) Plan fact that did not reproduce: course/versions.md and the Part plan say class-transformer 0.5.1 was published 2022-12-09; `npm view class-transformer time` gives 2021-11-22 for 0.5.1 (2022-12-09 is the registry's `modified` date, the day class-validator 0.14.0 came out). The maintenance fact is "no release since 2021-11-22". This plan edits no versions.md cell; the 5.4.8 writer corrects that one cell and says so.
- **D133** (2026-12-30, Chapter 5.4 plan) Test target: +30 passing tests, Lab A 12 (controller 8, binding 3, service net +1) and Lab B 18 (contract 11, nest-host 5, store-module 2); `test:nest` 64 passing and 13 skipped (77 registered), `npm test` is 669 then `test:nest`; `server` 287 and `api-express` 76 unchanged. Baseline re-run 2026-12-30: 669, 34, 287, 76, typecheck exit 0. Skipped tests are reported separately from passing ones.
- **D134** (2026-12-30, Chapter 5.4 plan) URI versioning (`enableVersioning({ type: VersioningType.URI })`, `@Controller({ path, version })`: `/v1/orders` 200, `/orders` 404) is named as the mechanism and run once in 5.4.2; Express 5 path syntax in routes (`*splat` gives an array, `{/:id}` is optional) is shown there as Express's (5.1.6); header and media-type versioning are named only.
- **D135** (2026-12-30, Chapter 5.4 plan) Examples extend the 5.3 runner (`node scripts/run-nest-example.mjs examples/5.4/<file>.mts`): `5.4/**` is excluded from `examples/tsconfig.json`, included in the two Nest tsconfigs and in the Nest pattern of `scripts/typecheck-examples.mjs`; the 5.4.2 writer makes these three changes and reports them. Builders are copied from `examples/5.3/` by the 5.4.1 writer.
- **D136** (2026-12-30, Chapter 5.4 plan) Mutation tooling is copied from `examples/5.3/mutate.mjs` with a new file list; planned about 85 lab mutants (Lab A 45, Lab B 40) and 45 for the exercises; removing `passthrough` makes a request hang and is counted as a hang, not a kill.
- **D137** (2026-12-30, Section 5.4.1) The Chapter 5.4 builders are copies of the 5.3 ones retargeted to 5.4 (15 section names; build-key skips until `examples/5.4/key-template.md` exists; check-blocks reads `examples/5.4`, `acme-orders`, `course` and the chapter-state folders of 5.1 to 5.4). The 5.4 version box lists Node.js, TypeScript, NestJS, Zod, class-validator, class-transformer and `@nestjs/mapped-types` (`examples/5.4/probe-versions.sh`, two identical runs). The opening section asks the plan's eight questions and adds none for 5.4.9, to stay within the 190-word target.
- **D138** (2026-12-30, Section 5.4.2) Runner configs (D135): `5.4/**` added to the `exclude` of `examples/tsconfig.json`; `examples/tsconfig.nest.json` `include` gains `5.4/**/*.mts`; `tsconfig.nest.build.json` needs no edit because it extends `tsconfig.nest.json` (it inherits the include); the Nest pattern of `scripts/typecheck-examples.mjs` is `examples/{5.3,5.4}/**/*.mts` (three `ok` lines). Examples `routes.mts`, `paths.mts`, `versioning.mts` are cut-down reruns of probes P1, P1b and P9 (same outputs), run twice by `probe-controllers.sh`, identical. Prose 326 words (target 360). Not shown in the section: `@Head`/`@Options` (cross-referenced to 5.3.12), `Controller` `host`, `@Sse`, `@HostParam`.
- **D139** (2026-12-30, Section 5.4.3) Plan versus run: P2's rows are re-run in `params.mts` as one table without headers (the contract status codes and bodies only, port 0); the P2 `@Headers()` whole-object row and the `@Req()` header check were dropped (named "not run"). `bad-input.mts` carries the P11 line (`design:paramtypes` of an interface-typed handler: `String, Object`) read with `Reflect.getMetadata`, and a wrong-typed body (`qty: "many"` accepted, 201) as the step-7 break. Error rows print only the `message` (long JSON lines exceed 90 characters). `probe-params.sh` re-saves both outputs twice.
- **D140** (2026-12-30, Section 5.4.4) Plan versus run: `status.mts` re-runs P1's status and return rows with explicit `unknown` return types and port 0 (the route-order rows stay in 5.4.2); `response.mts` re-runs P3 with the `own` handler answering 202 (the probe used 201) so the row differs from the default. The `A%2FB` in `Location` is the handler's own `encodeURIComponent`, not Express's: the run does not show whether `res.location` would encode a raw ref, so the section says "the handler encoded the ref itself". The `@Res()` trade-off (loses interceptors) is "recalled, not run" with the docs page named, per the Part 05 brief (docs.nestjs.com returns 403). `@HttpCode(HttpStatus.CREATED)` restating a default is kept in the lab (D128). Not run: `@Redirect` with a computed status, `@Header` on a failing route, a ref with a line break. 313 prose words (target 340).
- **D141** (2026-12-30, Section 5.4.5) Plan versus run: `streamable.mts` re-runs P4 (type, disposition, length, failures before and after the first chunk, next request served) and `abort.mts` the abort run, both with port 0 and `AbortSignal.timeout`; `streaming-body.mts` (P4b) keeps objects, strings and a bare `Readable` and drops the Buffer rows. The bare `Readable` answered `text/plain; charset=utf-8` and its body arrived, as in P4b. The cause "headers already sent" is stated as the status being 200 in the run; the read of `router-response-controller.js` is cited only in the version box (`stream()` and `streaming-body.js` exist in the installed `@nestjs/core`; the type-from-first-chunk rule is the plan's reading and the run agrees). Plan items not run: ending the stream with an error line (named), `ReadableStream` bodies, `@Sse`. `probe-streaming.sh` re-saves the three outputs twice. 312 prose words (target 340).
- **D142** (2026-12-30, Section 5.4.6) Plan versus run: `shapes.mts` and `schema-or-class.mts` are plain `.mts` files with Zod only (no decorators, so run with `node`, not `run-nest-example.mjs`), self-contained with a stand-in order schema (no `acme-orders` import); the stored row uses `order_ref`, `ccy`, `lines` (JSON text), `version`, and `qty` replaces `quantity` so output lines stay within 90 characters. The `import type` DTO finding (P6b) stays in 5.4.8 where the plan places it. Prose 328 words (plan 360); the leak is shown by `stored` against `mapped`, not by a separate printed line. Forward references: 5.4.8, 5.4.10, Chapter 7.4.
- **D143** (2026-12-30, Section 5.4.7) Plan versus run: the planned `transform.mts` is folded into `schema-pipe.mts` (a `/raw` route with `transform: false` beside the default pipe), so there are three examples (`schema-pipe.mts`, `coded-pipe.mts`, `bind-guard.mts`) run by `probe-validation.sh`, twice, identical. Schema messages are custom strings (`"required"`, `"must be 1 or more"`, `limit must be 1 to 100`) and error bodies print as the `message` array so output lines stay within 90 characters. `bind-guard.mts` runs the guard on a good and a bad controller (the lab's `binding.test.mts` is 5.4.11's). Not run and said so: Valibot and ArkType, `validateCustomDecorators`, `validateOptions`, `maxErrorMessagesLength` (only its default is cited, `.d.ts:45`); `errorFormat` is not an option of the 12.8.0 pipe, so it is not named. Prose 408 words (target 430).
- **D144** (2026-12-30, Section 5.4.8) Plan versus run: `class-dto.mts` merges the P6 cases into one DTO (`NewThing`, `Page`) and prints bodies as one error per line; Nest's `forbidNonWhitelisted` warning is captured with `Logger.overrideLogger` set before the pipes are built (the constructor logs it; `NestFactory.create` with `logger: false` resets the override, so it must come first) and printed as its first clause. `import-type.mts` needs `thing-dto.mts` (a class cannot be type-imported from its own file); `tsc` accepted both imports. `mapped.mts` runs `PartialType` (good, `qty` 0) and `OmitType` once. Root `package.json`/`package-lock.json` took the three packages (D130): 209 to 215 packages, 6 added (class-validator, class-transformer, `@nestjs/mapped-types`, `@types/validator`, `validator`, `libphonenumber-js`), no peer warning. D132 applied: course/versions.md cell corrected to 2021-11-22 (registry: `time["0.5.1"]` 2021-11-22, `modified` 2022-12-09); course/plans/part-05.md line 541 still says 2022-12-09 because D132 assigns only the versions.md cell. Not run: nested DTOs, groups, custom validators. Prose 359 words (target 380).
- **D145** (2026-12-30, Section 5.4.9) Plan versus run: the planned `limit-compare.mts` also runs a raw `Number(limit)` route and `DefaultValuePipe(20)` before `ParseIntPipe` beside the Zod `limit` schema; `parse-pipes.mts` carries the Parse set (P7 rows) with `optional` and `errorHttpStatusCode` (a 19-digit string printed `10000000000000000000`); `error-shapes.mts` runs the P5b exception bodies plus the schema and Parse pipe defaults and prints whether the input `<b>` is echoed (none did). The `coded()` factory (D124) is not re-run: Section 5.4.7's `coded-pipe.mts` prints it and 5.4.9 cross-references it. Plan claim not reproduced as written: `?limit=abc` with `Number(limit)` is not a 500 in the run; the raw route answers 200 with `null` (NaN in JSON), so the section says that. Cited from the installed 12.8.0 source: `parse-int.pipe.js:36-39,45-48` (shape test), `default-value.pipe.js:22-26`, `base-exception-filter.js:25-37` (an object body is sent as is) and `http.exception.js:128`. Not run: `ParseFilePipe`, `ParseArrayPipe` beyond one row with a separator, `exceptionFactory` on a Parse pipe (named). Long error bodies are cut before their second member in the script so output lines stay within 90 characters. Prose 313 words (target 340).
- **D146** (2026-12-30, Section 5.4.10) Plan versus run: the planned `serializer.mts` and `leak.mts` are as in P8 but self-contained with port 0 and `unknown`-free return types; `leak.mts` also runs a hand-mapped route (the cheapest fix), the schema interceptor is bound on the controller and `@SerializeOptions` per handler. Reproduced from P8: the leak (200 with `passwordHash`), schema strip, array item by item, a failing item is a bare 500 (`Serialization failed: ...` thrown, not sent), `ClassSerializerInterceptor` strips an instance and leaks a plain object. Cited from the installed 12.8.0 source: `standard-schema-serializer.interceptor.js:154-156` (arrays), `:176` (the thrown message), `class-serializer.interceptor.js:82-87`. The cause of the plain-object leak is stated as what the run shows, not as a class-transformer internal. Interceptor defined in one sentence (Chapter 5.5 owns it). D131 kept: the lab uses no serializer. Prose 294 words (target 310).
- **D147** (2026-12-30, Section 5.4.11) Differences from the plan, all from runs or from a gap in the plan. (1) The plan's Lab A lists `list` and `exportLines()` on the service but puts the `EXPORT_LINES` token in Lab B, so Lab A has no source for the log lines. `OrdersService` therefore injects `CONFIG` (third constructor parameter, by token) and reads `createReadStream(path.join(config.DATA_DIR, LOG_NAME))`, which is what `startApp` passes the host (`start-app.mts:99`); `tokens.mts`, `store.module.mts` and `nest-host.mts` are unchanged. Lab B replaces it with `EXPORT_LINES` as planned (its two store-module tests stay Lab B's). (2) The controller tests use the real file store in a temporary folder (`StoreModule.forRoot()`), not an overridden store, because the list reads the log file and `memoryStore` has none. (3) `coded()` joins the issues' `message` with `"; "` and no path prefix (the 5.4.7 `coded-pipe.mts` version); Express's `formatIssues` prefixes `path: `, so a Nest query message reads `Too small: expected number to be >=1` where Express's reads `limit: ...`; the contract checks the code only. (4) `OrdersController` injects `OrdersService` by class (`design:paramtypes` is `[OrdersService]`, read by `binding.test.mts`); `app-module.test.mts` now expects `[Object, Object, Object]` for `OrdersService` (all three parameters are tokens), so the glossary row "metadata guard test" (5.3.11, `[Object, Object, OrderParser]`) describes the state printed there. (5) `binding.test.mts` has two negative controls (a class with a schema and no pipe; a class with `export` after `:ref`) so a guard that always passed would fail; the failing run is `lab-a-guard-output.txt` (a scratch copy, the body's pipe removed: `tsc` and the build exit 0, the guard reports `create 3:0`, two HTTP tests also fail). (6) Tests: 12 as planned (controller 8, binding 3, `orders-service.test.mts` 6 to 7: the invalid-order case left, `list` and `exportLines` came in); `test:nest` 46, `npm test` 669 then 46, server 287, api-express 76, typecheck exit 0; ten runs idle and ten under eight busy loops: 46 and 0 failures every time. (7) The demo starts the real compiled `serve-nest.mjs` (ports 3725 to 3727: normal, `LOG_LEVEL=warn`, a short `API_TOKEN`); the hang proof `probe-lab-a-hang.sh` uses 3727 after it, one at a time. The log rows print without `time` and `pid`. (8) `x-powered-by` and `etag` are still sent (the survivor run lists them); Lab B removes them. README: one sentence changed and one bullet reworded. 382 prose words (target 410, ceiling 443).
- **D148** (2026-12-30, Section 5.4.11) Mutants. `examples/5.4/mutate.mjs` is `examples/5.3/mutate.mjs` with the four files of `api-nest/src/orders` (`MUTATE_FILES` names another set for Lab B); `lab-a-manual-mutants.mjs` holds 59 hand-written mutants (pipes, schemas, codes, factory, status, decorator order, `passthrough`, `Location`, routes, forwarding, service tokens and log, re-exports, module lists, one hang). 89 candidates (30 generated), 14 skipped (10 do not parse, the `<` and `>` of generics; 4 type positions), 75 run: 63 killed by their own test files, 1 only by another (`exports: []`, the `Consumer` provider), 1 hung (exit 124, no `-k` kill), 10 survived; two runs, identical report, detail and tsv. The plan's "about 45" was low. The `passthrough` mutant is a failed test (the request is aborted after 10 s by `AbortSignal.timeout`, not a hung run); `probe-lab-a-hang.sh` shows both hang mutants on a running process (`timeout -k 2 5 curl` exit 124, `/health` still 200, unmutated 201). The 10 survivors: three deleted field declarations (the type check kills them, TS2339), `await` removed on `place` (a store whose `put` rejects: 500 against 201 and one unhandled rejection), the `"; "` join and a `slice(0, 1)` (a query with two bad fields), `find(ref.toUpperCase())` (a lower-case stored ref: 200 against 404), `@Injectable()` removed on the service (only `__injectable__` differs; TS6133), `@HttpCode(HttpStatus.CREATED)` removed (D128: no answer differs on a valid POST, the same POST again and an invalid POST; only the `__httpCode__` metadata differs; TS6133) and the decorator order `@HttpCode` before `@Post` (no observation differs). Five of the ten pass `tsc`. None is called equivalent without the run in `lab-a-survivor-output.txt`; "behaves alike on every input tried" is the strongest wording used. The scripts read the live tree and edit a scratch copy; each ends with the live files and `git status` unchanged, no process left.
- **D149** (2026-12-30, Section 5.4.11) Chapter state. Sections 5.3.11 and 5.3.12 print files this lab changed or deleted, so `examples/5.4/chapter-state/` holds byte copies taken before the change (`before-lab-a-order-parser.mts.txt`, `-orders.service.mts.txt`, `-orders.module.mts.txt`, `-orders-service.test.mts.txt`, `-app-module.test.mts.txt`); the two 5.3 templates are retargeted by path only (`build-section --check` for 5.3 equal, generated files byte-identical) and `examples/5.3/check-blocks.mjs` reads `examples/5.4/chapter-state` too (D105's change: a `// file:` block equal to a saved state passes). `git rm` removed `order-parser.mts`.
- **D150** (2026-12-30, Section 5.4.12) Plan versus run (Express settings and the body limit). The plan's P10 said settings made after `create` do nothing for `case sensitive routing`, `strict routing`, `x-powered-by` and `etag`. `express-settings.mts` (two runs equal) shows that after `create` `/Echo` and `/echo/` stay 200 (the two routing settings do nothing) but `x-powered-by` is off: only the routing settings need an `express()` handed to `new ExpressAdapter(...)` (D126 stands for them; `etag` was not run after `create`, the host sets it on the handed instance). The plan also said a body limit needs `bodyParser: false` plus `useBodyParser`. `body-parser.mts` (two runs equal), a 200 KB JSON body against a 1 MiB request: without `useBodyParser` 413; `useBodyParser("json", { limit })` before `init()` 201 with the default `bodyParser` and with `false`; after `init()` 413. What `false` changes is the form parser (a form body reads as an object by default, as `undefined` with `false`). The host keeps `bodyParser: false` (one JSON parser only), so the generated `true` and the removed option survive Lab B's mutants; a form-encoded body tells them apart (both answer 400), see `lab-b-survivor-output.txt`.
- **D151** (2026-12-30, Section 5.4.12) Tests and files. The 18 new tests sit in new files, not in `store-module.test.mts` and `nest-host.test.mts` as the plan said, so that the files 5.3.12 prints stay as printed: `store-exports.test.mts` 2, `host-settings.test.mts` 5, `contract.test.mts` 11 passing and 13 skipped. `test:nest` is 77 registered: 64 pass, 13 skipped, 0 fail; `npm test` 669 then 64 (the runner's second summary prints `tests 77`); server 287; api-express 76; typecheck exit 0; ten runs idle and ten under eight busy loops all `pass 64 fail 0 skipped 13`. Two host tests carry an input that kills a Lab A survivor without adding a test: the `x-powered-by` test posts to a failing store (status 500: `await` removed on `place` now dies) and the path test stores `PO-1` and `po-1` (the `find(ref.toUpperCase())` mutant now dies). `app-module.test.mts` changes one assertion: `OrdersService`'s `design:paramtypes` is `[Object, Object, Function]` (the export reader is a function type; an interface or type alias to a function type is still recorded as `Function`, a build run showed it). A borrowed store given no `exportLines` still boots: its `EXPORT_LINES` is a function that throws when called, so Lab A's tests and `lifecycle.test.mts` are unchanged.
- **D152** (2026-12-30, Section 5.4.12) The suite gate. `ApiFeatures.pipeline?: boolean`; the module constant `limit` is renamed `always` and `describeOrderApi` declares `limit` as `always` plus a `skip` when `pipeline === false`. The 13 gated cases keep `limit` and the 11 others use `always`, so the four cases that 5.1.12 prints as an excerpt are unchanged lines and that section builds byte-identical (the plan's `gated` constant would have changed them). The Express and server callers do not pass the flag; their 45 contract cases still pass (`api-express` 76, `server` 287). Chapter state: `examples/5.4/chapter-state/before-lab-b-{tokens,store.module,app.module,nest-host,orders.controller,orders.service}.mts.txt` and `before-lab-b-app-module.test.mts.txt` (the 5.3.11, 5.3.12 and 5.4.11 templates are retargeted by path only, `build-section --check` equal for 5.1 to 5.4 and the three keys); the suite's copy is `examples/5.2/chapter-state/before-lab-b-order-api.suite.mts.txt` so that `examples/5.2/check-blocks.mjs` finds it without a change. `examples/tsconfig.nest.json` excludes `5.4/lab-b-differences.mts` as it does the 5.3 one (it imports acme-orders outside `rootDir`; the first run of `run-nest-example` without the exclude wrote stray `.mjs` files into acme-orders, deleted before any gate).
- **D153** (2026-12-30, Section 5.4.12) Mutants. `probe-lab-b-mutants.sh` reuses `mutate.mjs` (`MUTATE_FILES`: the controller, the service, the store module, the app module and the host: 64 generated candidates) and `lab-b-manual-mutants.mjs` (58 hand-written: the export route and its order, type and body, the six Lab A hand-written survivors, the `EXPORT_LINES` providers, the Express settings, the adapter, the body parser flag, option and order, the gate and its cases, the arguments of `contract.test.mts` and `host-settings.test.mts`). 122 candidates, 16 skipped (12 do not parse, 4 type positions), 106 run: 79 killed by their own tests, 4 only by another file, 1 hung (exit 124: `passthrough` true to false), 22 survived; two runs identical (report, detail and tsv). A run that passes every test but changes the summary's pass or skipped counts is a survivor marked `counts only` (4: three cases moved from run to skipped, and `list: true` removed). 22 survivors: eight of Lab A's ten (three field declarations the typecheck kills, the `; ` join, `slice(0, 1)`, `@HttpCode` removed, the decorator order, `@Injectable()` removed), a ninth field declaration (`StoreCloser.store`, typecheck kills), `.pause()` on the export (equal on 2 and 300 orders), three body-parser mutants (a form-encoded body differs, both answer 400), the skip reason text, three cases moved between run and skipped, `list: true` removed, three teardown lines of the contract test (one leaks the fixture's folder: `LEFT 11 folder(s)`) and one host-test argument. Lab A's saved tables are unchanged. Lab B's tests killed two of the ten: the `await` removed on `place` (a failing store answers 500) and `find(ref.toUpperCase())` (a lower-case ref). The rest need inputs Lab B does not own (two bad query fields: Chapter 5.5's error shape) or have no observable difference. `probe-lab-b-survivors.sh` (two runs equal) tries each source survivor against twelve observation lines; `probe-lab-b-hang.sh` shows the hung mutant on a running process (`timeout -k 2 5 curl` exit 124, `/health` 200, port 3730 free after). Lab A's scripts (`probe-lab-a*.sh`) read the live tree and describe the tree at 5.4.11; they are not re-run and their saved outputs are Lab A's record.
- **D154** (2026-12-30, Section 5.4.12) Demo and tables. `lab-b-demo.sh` starts the compiled `serve-nest.mjs` on 3728 (normal), 3729 (`BODY_LIMIT_BYTES=64`: Nest's own 413 body) and 3730 (a restart over 3728's folder: the export reads the stored lines); the ports are free before and after. `lab-b-differences.mts` repeats 5.3.12's table with the orders routes and Lab B's settings: `x-powered-by` and `etag` are now absent on both servers, `GET /health/` and `GET /HEALTH` are 404 on both (Nest's body shape differs), the DIFF rows are answers that skipped cases assert (the 405 with `Allow`, the 404 shape); the other skipped cases need inputs the table does not send. `class-validator` DTO comparison: `examples/5.4/dto-comparison/dto-comparison.mts` repeats the schema's rules (the example compiles only its own folder, so the schema is not imported); not in the lab (D130). README: three bullets reworded.
- **D155** (2026-12-30, Section 5.4.13) Plan versus run. The plan's five runs are one program, `examples/5.4/clinic.mts` (one controller with five broken handlers, port 0, a 400 ms timeout per call), instead of five files: each earlier section (5.4.2, 5.4.4, 5.4.7, 5.4.8, 5.4.10) keeps its own run and the clinic repeats only the symptom line (status, content-type, body). Reproduced from the plan: a schema with no pipe answers 201 on a bad body (P5 a); `:ref` before `export` answers `{"ref":"export"}` (P1); `@Res()` without a send gives no answer in 400 ms (P3); an `import type` DTO has `design:paramtypes` `["Function"]` and a bad body answers 201 (P6b); the stored shape leaks `passwordHash` (P8). `ROUTE_ARGS_METADATA` for the schema handler prints `3:0: schema=true pipes=0`. The route-order symptom needs the other routes to have two segments (`c/hang`, `e/leak`), since `:ref` matches one segment. The three warnings without runs cite 5.4.9, 5.4.8 and 5.4.5. No glossary row: the section defines no term. Prose 214 words (target 230, ceiling 248). Two runs identical; no live file changed.

- **D156** (2026-12-30, Section 5.4.14) Exercise design. Six exercises, each a starter, a compiled check and a solution under `examples/5.4/{exercises,solutions}/ex-*` (routes, accepted, patch, limit, export, leak), copied from 5.3.14's layout (`harness.mts`, `run-all.sh`, `repeat.sh`, probe, report); the harness adds `serve`, `using` and `send` (port 0 only). The prediction exercises (1, 2, 4, 6) export a value the student fills in, and the check compares it with a real run. The plan's "guard test" (3) is a function `hasPipes` that reads `ROUTE_ARGS_METADATA`, checked against given controllers (no schema, a schema without a pipe, one piped and one unpiped parameter, fully piped). Exercise 5 uses an async generator that wraps the source, so destroying the response destroys the source, and the check proves abort and fail-closed. In 5.4.8's terms, exercise 6's "difference for an extra key" is the three key lists (schema, `whitelist`, none): Zod and `whitelist: true` both strip, a `ValidationPipe` without it keeps the key. The solutions go in the key (5.4.16) by reference to these files.
- **D157** (2026-12-30, Section 5.4.14) Mutants. 103 candidates (39 generated by `mutate.mjs` through `MUTATE_FILES`, 52 hand-written in `exercises/manual-mutants.mjs`, 12 skipped as not parsing), 91 run, 87 killed, 4 survived (2 `transform` flags the keys-only answers cannot show, the `whitelist`-only pipe variant, and the unreachable `Swapped.all`). The first run killed 67 of 88: the survivors were unchecked boundaries of the given schemas (`min(1)`, `max(80)`, `max(100)`), a guard with no schema parameter, and an `every` that should not be `some`; the checks were strengthened rather than the survivors excused. The plan's "about 45" mutants was exceeded.
- **D158** (2026-12-30, Section 5.4.15) Interview and quiz. Ten interview questions in the plan's order (controller, route order, request values, `passthrough`, streaming, three shapes, Standard Schema, class-validator against a schema, `ParseIntPipe`, leaks), each with one short follow-up; answers and notes in 5.4.16 (`examples/5.4/quiz-answers.md`, the 5.3 pattern). The quiz is one program, `examples/5.4/quiz/quiz.mts`, two controllers on port 0 (the swapped pair needs its own controller `x`, since `:ref` matches one segment and would catch the other quiz routes; D155). Item 8 uses `ValidationPipe({ transform: false })`; item 9 returns a plain copy of a class with `@Exclude`. Outputs: 201, `text/html; charset=utf-8`, `one export`, `string`, 201, 7, `limit 101`, `ref,extra`, `{"id":"u1","passwordHash":"s3"}`; two runs identical (`probe-quiz.sh`). No glossary row: the section defines no term. Prose 245 words.
- **D159** (2026-12-30, Section 5.4.16) Key. Built by `examples/5.4/build-key.mjs` from `examples/5.4/key-template.md` and saved files only (quiz and exercise outputs not re-run). Further reading was probed once, twice identical (`probe-reading.sh`): zod.dev, the class-validator and class-transformer READMEs and the Nest README answered 200; standardschema.dev answered 000 (proxy 403), so it is named as not fetched, with the seven docs.nestjs.com pages. Patch exercise cites 5.4.9 as 5.4.14 does. 1,446 prose words, ten notes of 100 to 107 words (D44).
- **D160** (2026-12-30, Section 5.4.16) Glossary ids. The site test failed on two duplicate term ids from Chapter 5.4's rows (`route order` of 5.1.5 and 5.4.2; `redirect()` of 3.6.9 and `@Redirect` of 5.4.4). The 5.4 rows are renamed `route order (Nest sense)` and `@Redirect` decorator; no definition text changed.

- **D161** (2026-12-30, Chapter 5.4 review fixes) Standing delegation: every author decision took the reviewer's recommended option. B-1: `check-blocks.mjs` of 5.1 to 5.4 now fails a `text` block that starts with a `$ node scripts/run-nest-example.mjs` line and holds `: error TS` or `tsc exited` (a compile error is not program output); the two B-1 outputs (`express-settings`, `dto-comparison`) were re-run twice with the same command, saved with their `-run1` twins (identical) and 5.4.12 rebuilt. No prose change was needed beyond Step 5 saying what the run shows.
- **D162** (2026-12-30, Chapter 5.4 review fixes) F-1 option A: `examples/5.4/res-interceptor.mts` and `probe-res.sh` (two runs, identical) show an interceptor mapping every result to `{ wrapped }` on three routes: plain 200 `{"wrapped":{"a":1}}`, `@Res()` with `@HttpCode(202)` 202 `{"own":true}`, `@Res({ passthrough: true })` 202 wrapped; the log is `before,after` on all three. 5.4.5 prints it and says interceptors still run but cannot change a reply already sent; 5.4.4 says the same by reference. The earlier "loses the interceptors" (recalled, not run) is withdrawn.
- **D163** (2026-12-30, Chapter 5.4 review fixes) Wording decisions: F-4 "became 5 here because of `@Type(() => Number)`" (no unsaved `enableImplicitConversion` claim; glossary "only" dropped); F-9 one sentence at the start of 5.4.11 Step 1 saying the Lab A blocks print Lab A's state, with `git archive a9aa099 acme-orders` (D118's choice for 5.3); F-14 `probe-reading.sh` also tries `https://docs.nestjs.com/controllers` (saved `000`, proxy 403) and the key lists "Fastify; guards and global pipes (5.5); `ParseFilePipe`; `@Sse`; nested DTOs; other "Not run" lists". The key stays under 1,450 (1,443) by cutting the obligations reference, two "said, not measured" clauses and one redundant sentence in note 2.
- **D164** (2026-12-30, Chapter 5.4 review fixes) Documents: the 13 glossary rows of 5.4.6, 5.4.7 and 5.4.11 moved to their alphabetical places (a leading "the" ignored); `course/versions.md` gained the `@nestjs/mapped-types` 12.0.2 row; `course/plans/part-05.md` line 541 now says class-transformer 0.5.1 was published 2021-11-22 (this log's older entries stay, append-only; D132 supersedes them); `course/plans/chapter-5.4.md` gained a one-paragraph P10 erratum pointing to D150 and D126 is left as written.
- **D165** (2026-12-30, Chapter 5.4 review fixes) Word budget: chapter prose 6,101 (target at most 6,200, cap 7,000); 5.4.5 is 367 of its 367 ceiling, 5.4.11 415 of 443, 5.4.12 381 of 421, 5.4.16 1,443 of 1,450. Step 9 sentences added in 5.4.2, 5.4.4, 5.4.5 and 5.4.10 (N-1); N-3 to N-7, F-2, F-3, F-5 to F-8, F-15 and F-16 are text fixes in the templates (see the Resolution in reviews/chapter-5.4.md).
- **D166** (2026-12-30, Chapter 5.5 plan) Sections and budget: 16 files, **nine** core sections, 6,200 planned prose words (key 1,400 with a hard stop at 1,450). The Part plan's ten core sections, 17 files and 6,600 words are replaced by the author's brief; `ExecutionContext` is taught inside the guard section (5.5.4), the `APP_*` tokens get 5.5.10. Expected draft 5,750 to 6,020; about 650 words for the fix pass under the 7,000 cap.
- **D167** (2026-12-30, Chapter 5.5 plan) The authentication rule that binds the chapter (guards read stub tokens only, Part 08 owns real authentication) is the Part plan's **D5**; the brief called it "D4", but D4 is validation. No behaviour changes.
- **D168** (2026-12-30, Chapter 5.5 plan) Order, as run in Nest 12.8.0 (probes P1, P7): middleware, guards, interceptors (before), pipes, handler, interceptors (after, reverse), filter; **`APP_*` providers run before `useGlobal*`** for guards, interceptors and pipes (a first belief and the usual recall put `useGlobal*` first: it did not reproduce); the last registered matching filter is checked first, so a catch-all registered after a specific filter shadows it; `useGlobalFilters` beats `APP_FILTER`. The book writes "the run shows", never "documented".
- **D169** (2026-12-30, Chapter 5.5 plan) Body parsing (amends D126): a global body parser (Nest's default or `useBodyParser`) reads the body before routing, so `POST /health`, `POST /orders/PO-1` and `POST /orders/export` with bad JSON answer 400 BAD_JSON instead of 405 (3 of the 13 cases failed in the prototype). The lab keeps `bodyParser: false` and mounts `declaredLength(limit)` and `express.json({ limit })` as consumer middleware for `{ path: "orders", method: POST }`; the 413 body is the contract's own. 5.4.12 is closed and not edited (its chapter-state copy keeps the old `nest-host.mts`). Testing apps must pass `bodyParser: false` (with the default parser the request id is missing from a 400).
- **D170** (2026-12-30, Chapter 5.5 plan) The 405 answers come from explicit `@All()` fallbacks declared after the real routes that throw `MethodNotAllowed` (a `MethodNotAllowedException` with an `allow` field, set on the response by the filter); a metadata-driven route table was rejected (more machinery, no gain). Middleware in the lab is functional (the reused Express `requestContext()` and `declaredLength()`); class middleware is taught and run, not used.
- **D171** (2026-12-30, Chapter 5.5 plan) `AppExceptionFilter` is a `@Catch()` catch-all that unwraps `cause` and calls the reused `handleError` and `mapError` on the raw Express response (one error mapping for three frameworks). `HttpAdapterHost` is taught once in 5.5.9 and not used in the lab (Fastify is 5.10's). The lab's `ContractPipe` is custom because the contract wants a code per input type (INVALID_ORDER, INVALID_QUERY, INVALID_PARAM); a global `StandardSchemaValidationPipe` with only a `schema` option already validates (P6), so a custom pipe is a design reason, not a need.
- **D172** (2026-12-30, Chapter 5.5 plan) The timeout interceptor maps `TimeoutError` to 503 `{ error: { code: "TIMEOUT" } }` with no message (503 matches SUPPLIER_UNAVAILABLE; 408 means a slow client, 504 is a proxy's). The handler is **not** cancelled: the order was stored after the 503 in the prototype (P5, P14). Documented and asserted by a test; an abort signal and idempotency keys are the named fixes.
- **D173** (2026-12-30, Chapter 5.5 plan) Global bindings live in one `PipelineModule` with `APP_*` tokens; the guard is bound with `{ provide: APP_GUARD, useExisting: BearerGuard }` so a test can `overrideProvider(BearerGuard)`, because `overrideGuard` does not replace an `APP_GUARD useClass` (P8). Interceptor order: `LoggingInterceptor` first (outermost), then `TimeoutInterceptor` (P11).
- **D174** (2026-12-30, Chapter 5.5 plan) `LoggingInterceptor` logs one `handled` row (handler name and elapsed ms as a field); the filter logs every refused request with the request id; an access-log middleware is named, not built.
- **D175** (2026-12-30, Chapter 5.5 plan) `BearerGuard` reads `Authorization: Bearer tok-...` against a fixture table (`tok-ana` staff, `tok-bo` shopper), sets `request.principal`, and answers one code (`UNAUTHENTICATED`) for a missing or an unknown token. The rows' `tenantId` stays `unknown` (the access middleware reads `x-tenant-id`); matching the token's tenant to the header is 5.6's tenant resolution.
- **D176** (2026-12-30, Chapter 5.5 plan) Shared suite: `ApiFeatures` gains `headers` and `auth`; the `pipeline` flag and its gate are deleted (the prototype kept them, unused); Nest registers 29 cases (24 contract and 5 auth), 29 pass, 0 skipped; the Express and server callers pass neither new flag, so 24 and 21 do not move. The four printing sections (5.1.11, 5.1.12, 5.2.11, 5.4.12) are retargeted to chapter-state copies.
- **D177** (2026-12-30, Chapter 5.5 plan) The 5.4.12 differences table has **10 DIFF rows**, not 13; 13 is the number of skipped suite cases (the 5.4 plan and Part plan wording mixed them up). After the lab 3 rows remain and are correct: `HEAD /health` (Express answers `HEAD` itself), `GET /orders` (a route the Part 04 server lacks), `DELETE /orders` (`Allow GET, POST` against `POST`). The Nest requests of the table send `Bearer tok-ana`.
- **D178** (2026-12-30, Chapter 5.5 plan) Printing sections are found by a grep on the full path (`acme-orders/api-nest/...`); a grep on the base name matches the other frameworks' files with the same name.
- **D179** (2026-12-30, Chapter 5.5 plan) Test target: +32 passing and 13 skipped removed: Lab A 13 new (guard 4, filter 4, pipe 2, interceptors 3) and 12 existing tests edited; Lab B 19 (13 skipped cases now passing, 5 auth cases, 1 recording test). `test:nest` becomes 96 passing and 0 skipped; `npm test` 669 + 96 = 765; server 287 and api-express 76 unchanged. Measured in the prototype: 53 non-contract tests plus 29 contract cases is 82, plus 14 new.
- **D180** (2026-12-30, Chapter 5.5 plan) Examples extend the 5.3/5.4 runner (`5.5/**` excluded from `examples/tsconfig.json`, included in the two Nest tsconfigs and the Nest pattern of `scripts/typecheck-examples.mjs`); no new dependency (RxJS 7.8.2 is a dependency of `@nestjs/core`); the recording helper `record.mts` is written in 5.5.2; ports 3740 to 3754, one at a time.
- **D181** (2026-12-30, Chapter 5.5 plan) Testing apps use the production module list (including `PipelineModule`): without it there is no global pipe and a bad body answers 201 (the 5.4 silent failure through a missing import, P14).
- **D182** (2026-12-30, Chapter 5.5 plan) `binding.test.mts` (5.4.7's guard test) learns `APP_PIPE`: a schema is enforced by a pipe on the parameter or by a global `APP_PIPE` that `PipelineModule` must provide.
- **D183** (2026-12-30, Chapter 5.5 plan) Erratum candidate for 5.4.2 (closed, not edited): Nest 12.8.0's typings have `routeResolutionStrategy: 'specificity'` and `routeConflictPolicy` (`shadow: 'error'` fails the boot), both off by default (probe P10), so "route order decides" holds by default only. 5.5.2's version box states it; the 5.5 review decides whether 5.4.2 gains one sentence.
- **D184** (2026-12-30, Chapter 5.5 plan) The interaction of `@Res()` (without passthrough) with an interceptor's `map` is not probed in the plan (5.4.5's `res-interceptor.mts` covers `@Res` with the serializer only); the 5.5.7 writer runs it before stating anything. Probes whose results differ from the plan's first beliefs: D168, D169, D172, D173, D177.
- **D185** (2026-12-30, Section 5.5.1) Chapter 5.5 build machinery copied from examples/5.4 (`build-section.mjs` with the 5.5 names, `build-key.mjs` skipping until `key-template.md` exists, `check-blocks.mjs` reading examples/5.5, acme-orders, course and the chapter-state folders of 5.1 to 5.5 and keeping the `: error TS`/`tsc exited` guard, `samples.mjs`, `templates/`). `5.5/**` is excluded from `examples/tsconfig.json`; `examples/tsconfig.nest.json` includes it (`tsconfig.nest.build.json` extends that file, so it needs no edit) and `scripts/typecheck-examples.mjs` matches `examples/{5.3,5.4,5.5}/**/*.mts`. The 5.1 to 5.4 `check-blocks.mjs` files are not edited; each reads only its own chapter-state folders, and Lab A decides whether they need `examples/5.5/chapter-state`. The version box names no 12.8.0 fact with a number: the 12.8.0-only facts are flagged in the sections that use them. `probe-versions.sh` reads the pinned set from the root node_modules and installs nothing. 5.5.1 defines no glossary term (189 prose words, target 190).
- **D186** (2026-12-30, Section 5.5.2) `record.mts` (`trace`, `flush`) and `order-elements.mts` (one recording guard, interceptor, pipe and filter) are shared by later 5.5 examples; the element bodies are not printed here (they use `tap`, `ExecutionContext` and `ArgumentsHost`, owned by 5.5.4, 5.5.6, 5.5.7, 5.5.9) and the prose says so. `order.mts` binds `APP_GUARD` with `useValue` beside `useGlobalGuards` (one run shows `APP_GUARD` first; the other `APP_*` tokens are not run, recalled). Findings from the run: a guard refusal on a matched route is answered by the method-level filter; an unmatched path meets only the middleware and the global filter. `route-options.mts` runs `routeResolutionStrategy: specificity` (answers `export`) and `routeConflictPolicy: { shadow: "error" }` (boot fails); the version box states the erratum candidate for 5.4.2 (not edited). Version box holds an output block. 366 prose words (target 380).
- **D187** (2026-12-30, Section 5.5.3) Two examples: `middleware.mts` (four bindings by three requests, plus a class middleware with a constructor-injected provider) and `middleware-errors.mts` (context and three error forms). The plan's `forRoutes('*')`, `forRoutes("orders/:ref")`, `{ path: "*splat", ALL }`, the context reaching the interceptor, pipe and filter, and the `bodyParser: false` ordering are not re-run here: the section states only what its saved runs show and the version box says the `"*"` form is not run. The filter's context value is not printed (the filter's `note` runs only in the error paths, where the output shows the status and guard result). 348 prose words.
- **D188** (2026-12-30, Section 5.5.4) Two examples: `guards.mts` (a global `APP_GUARD` stub guard with `@Public()` read through `Reflector`, nine requests; then `@UseGuards` on one controller and a guard returning `false`) and `execution-context.mts` (HTTP fields from a real request, one hand-built RPC host through `ExecutionContextHost`). Plan P4's bare `UnauthorizedException()` (401 `{"message":"Unauthorized"}`) was not re-run, so the section states only the object-body 401; the run prints bodies cut to 36 characters to stay under 90 columns. `@Public()` appears here as plain `SetMetadata`, with a forward reference to 5.5.5; the hand-built WebSocket context and `getResponse`/`getNext` of P9 are not repeated. 342 prose words (target 370).

- **D189** (2026-12-30, Section 5.5.5) One example, `metadata.mts` (a global `RolesGuard` reading `Roles` from `Reflector.createDecorator<string[]>()` and `@Public()` from `SetMetadata`; `get`, `getAllAndOverride` and `getAllAndMerge` printed per request; `@Caller()` from `createParamDecorator`; `@Staff()` from `applyDecorators`; a controller with `@Staff()` and no guard). Plan P4's `get`/override/merge results reproduced with `["staff"]` on the method and `["shopper"]` on the class (merge `["staff","shopper"]`); the scalar-merge case (`[2,1]`) and the claim that a param decorator is piped (P6) are not re-run and not stated. `applyDecorators` applies a second `SetMetadata` (`audited`) that no guard reads, so the run proves only its role half. The wrong-target case is shown as `get(class)` being `undefined` on a method-level role; "a guard that treats undefined as no rule allows everyone" is the guard's own logic in the printed code (the run's allow-on-undefined branch is not exercised for a method-only role through `get(class)`). `Reflector.createDecorator` earlier availability is recalled. 327 prose words (target 350).
- **D190** (2026-12-30, Section 5.5.6) Two examples: `rxjs-minimum.mts` (plain RxJS, `node file.mts`) and `handler-observable.mts` (Nest, port 0). The plan's P12 results reproduced; `timeout` "stops waiting, not working" is shown with a plain promise wrapped by `from` (the flag is false at the `TimeoutError`, true after), not with a Nest handler, so P5's `finishedLate` through an interceptor is left to 5.5.7. `from(promise)` is used but not defined as a term. Glossary names `map`, `pipe` with "(RxJS)" because of `mapper` and `pipe (Nest sense)`. `Subscriber`/`new Observable` appear in code only. 276 prose words (target 300).
- **D191** (2026-12-30, Section 5.5.7) One example, `interceptors.mts` (Nest, port 0, two runs identical): `Logging` (name from `ExecutionContext`, a `timed true` flag not a duration), `Envelope` (`map`), `Deadline` (`timeout(50)` then `catchError` to `ServiceUnavailableException`), `Again` (`retry(2)`: 3 handler calls), `Seen` (`tap` `error` on a `ParseIntPipe` failure), `Stale` (never calls `handle()`). D184 resolved by run: with `@Res()` alone the interceptor's `map` runs and receives `undefined`, the body stays the handler's own (`{"own":true}`); with `@Res({ passthrough: true })` the `map` shapes the return value (`{"data":{"own":false}}`). P5 reproduced: the 503 answered while the handler finished later (`true` after 200 ms); a pipe's `BadRequestException` reaches the error path. Not re-run, so not stated: `StreamableFile` and `tap` order, a never-completing Observable on client abort, a guard refusal not seen by an interceptor (5.5.2 owns the unknown-path case), several interceptors under one token (5.5.10), the abort-signal fix (recalled). The plan's "interceptor vs decorator" is one sentence. Glossary: the 5.4.10 row `interceptor (Nest sense)` completed; five rows added. 335 prose words (target 370).

- **D192** (2026-12-30, Section 5.5.8) One example, `pipes.mts` (Nest, port 0, two runs identical): a `Spy` pipe on a controller (four of six parameters piped, keys `metatype,type,data,schema`), a plain `Error` (500) and a `BadRequestException` (400) thrown by a parameter pipe, a pipe returning `undefined` (handler got `undefined`), and a global `ContractPipe` (`APP_PIPE`, `useClass`) that delegates by `metadata.type` to three `coded` `StandardSchemaValidationPipe`s and passes `custom` values and parameters without a `schema` through (`INVALID_ORDER`, `INVALID_QUERY`, `INVALID_PARAM`). Not rerun here: the plan's P6 global `StandardSchemaValidationPipe` with only `schema` (left to the plan's probe, not stated in the section); method-level scope order (Section 5.5.2's run). `ContractPipe` is the section's small version; the lab (5.5.11) may extend it.
- **D193** (2026-12-30, Section 5.5.9) Four examples (`filters.mts`, `filter-order.mts`, `adapter.mts`, `unhandled.mts`, two identical runs each, `probe-filters.sh`). `AppExceptionFilter` imports the cut `handleError`, `toKnownError` and `HttpError` from `examples/5.2/handle-error-cut.mts` (the lab imports the real ones); an `HttpException` with a `cause` goes through `toKnownError(cause)`, one without becomes an `HttpError` with the body's `error.code` or `HTTP_<status>` and the message `request refused`. Run differences from the plan: a bad `%` is a 400 `URIError` only on a route with a `:ref` parameter (without one the router's 404 comes first); the unhandled 500's logger call received the `Error` object, `undefined` and the context `ExceptionsHandler` (not a message and a stack string); the 413's string body and the 405 `@All` fallback were not re-run, so the section states neither. The request id in the log is advice, not run (the lab adds it). `ExecutionContext extends ArgumentsHost` is read from the shipped typings (`@nestjs/common/interfaces/features/execution-context.interface.d.ts`), not run.
- **D194** (2026-12-30, Section 5.5.10) Two examples: `binding.mts` (self-contained: a controller-less `DenyModule`, `NeedsClock` with an optional constructor argument to show no injection, testing modules through `@nestjs/testing`) and `multiple.mts`. P8 and P11 reproduced. Not run, so not stated: a global filter or interceptor in a testing module, `APP_*` against `useGlobal*` order (5.5.2's run), `@UseGuards` against a testing module. The `useGlobalGuards` rows use `NeedsClock` rather than P8's `Reflector` pair. D182's trap is shown with a small `RefPipe` bound by `APP_PIPE` in a `PipelineModule` (not the lab's `ContractPipe`): `OrdersModule` alone answers 201 to a body without `ref`, with `PipelineModule` 400. The binding row of `main.ts` in a testing module is a module without the guard (the test does not run `main.ts`), labelled "not run". 306 prose words (target 340).

- **D195** (2026-12-30, Section 5.5.11) Lab A deviations from the plan, all in `acme-orders` and the book, none in `server/src` or `api-express/src`. (1) `BODY_LIMIT` is left to Lab B: Lab A adds only `HANDLER_TIMEOUT_MS` to `tokens.mts`. (2) The suite's `headers` feature (`ApiFeatures.headers`, a `fetch` wrapper, headers in the raw-socket case) moves into Lab A, because `AppModule` imports `PipelineModule` and the guarded routes would otherwise answer 401 to the contract suite; `contract.test.mts` passes `headers: bearer` and still `pipeline: false`; Lab B owes the `auth` cases and removes `pipeline`. (3) The tests use a new `pipeline-helpers.mts` (`bearer`, `shopper`, `startPipeline`) instead of changing `helpers.mts`, so no further chapter-state copy of `helpers.mts` is needed. (4) The "requestId on every log row" filter test moves to Lab B with the request-id middleware; Lab A's filter rows carry `tenantId: "unknown"`. (5) The existing files edited are five test files (orders-controller, binding, nest-host, host-settings, contract); 21 of the 77 passing tests fail against the old test files and new sources. Chapter-state copies of nine old files are in `examples/5.5/chapter-state/` (`before-lab-a-*.txt`); the closed templates of 5.3.12, 5.4.11 and 5.4.12 now print them, and the 5.1-5.4 `check-blocks.mjs` read that folder.
- **D196** (2026-12-30, Section 5.5.11) Counts and mutants. `test:nest` goes from 77 tests (64 pass, 13 skipped) to 90 tests: 77 pass, 0 fail, 13 skipped (13 new tests; Lab B adds the rest of the +32 and closes the 13 skips, ending at 96 passing); `npm test` root count stays 669. Ten runs idle and ten under eight busy loops: 77 pass, 0 fail in all twenty. Mutants (`mutate.mjs` classes plus 72 hand-written ones in `lab-a-manual-mutants.mjs`, two identical runs): 159 generated, 26 did not parse, 133 ran, 113 killed by the module's own test file, 2 by another file, 4 hung (`timeout -k`, exit 124; two shown on a real process), 14 survived, each with a true reason in `lab-a-mutant-reasons.tsv` (six `readonly` fields that only `tsc` rejects, one equivalent `cause !== undefined`, five that need an input no Lab A test sends, one deadline `+1` that only a duration assert sees, one interceptor-order swap for Lab B's recording test). A hung test cannot run `t.after`, so a killed run can leave a temporary folder; the script removes it and reports it. Ports 3745 to 3747 are the demo's.
- **D197** (2026-12-30, Section 5.5.12) Lab B deviations from the plan, all in `acme-orders` and the book, none in `server/src` or `api-express/src`. (1) `test:nest` ends at **97** tests, all passing, none skipped (the plan's 96): Lab B adds seven tests (the five `auth` cases, `request-id.test.mts` for the filter test that D195 moved here, and `pipeline-order.test.mts`) and the 13 skipped cases run; `npm test` sums 669 + 97 = 766. Against Lab A's sources only 7 of the 13 formerly skipped cases fail (four 405s, the declared-length case, two request-id cases); the other six already passed. (2) The recording test spies on the real elements (`t.mock.method` on the prototypes of `BearerGuard`, `ContractPipe`, the two interceptors and `AppExceptionFilter`, installed before the app is built because Nest binds a filter's `catch` while it builds) instead of a recording module of six invented elements, so the production `PipelineModule` is under test; it records middleware, guard, logging in, timeout in, pipe, handler, timeout out, logging out on a good request and `middleware, guard, filter` on a refused one. (3) `request-id.test.mts` uses the production host (`createNestHost`) over an in-memory store; the `api-nest ready` row has no request id and is cleared before the requests. (4) The closed-chapter copies: `before-lab-b-*.txt` in `examples/5.5/chapter-state/` hold the Lab A state of the two files that closed sections still print (the suite and `orders.controller.mts`); the 5.1.12 and 5.4.12 templates excerpt `before-lab-b-suite.mts.txt` (short name: the excerpt header must stay under 90 characters) and the 5.5.11 template prints `before-lab-b-orders.controller.mts.txt`. (5) `examples/5.5/lab-b-differences.mts` (the plan's table copy) is not written: the 5.5.12 budget is 390 words and the table needs its own section; D177's three remaining DIFF rows stay a plan fact, not a run.
- **D198** (2026-12-30, Section 5.5.12) Mutants. `mutate.mjs` gains `MUTATE_MIN_LINE` (only the auth block of the shared suite is mutated) and `MUTATE_SKIP_IN` (the `statement deleted` class in the suite is listed as skipped: a test that loses an assertion cannot fail, so the class says nothing about the code). 125 generated (88 by class, 37 hand-written in `lab-b-manual-mutants.mjs`), 18 skipped (4 type position, 4 do not parse, 10 deleted suite assertions), 107 run, two identical runs: 90 killed by the module's own test files, 2 by another file (`nest-host.mts:35` `false` to `true`, by a file outside the host's own three; the interceptor swap at `pipeline.module.mts:21` by `pipeline-order.test.mts`, the survivor Lab A deferred), 4 hung (`passthrough: false` and three `await api(t)` removals in suite cases, each `timeout -k` exit 124 and shown in `lab-b-hang-output.txt`), 11 survived, each with a true reason and an exposing probe in `lab-b-survivor-output.txt` (two `readonly` fields only `tsc` rejects; the 1 MiB default of `AppModule.register` that `createNestHost` never reads; `features.auth` `false` registers 24 cases and passes, `true` is killed only by the Part 04 and Express suites; `RequestMethod.ALL` needs a body on DELETE; `express.json`'s own limit needs a chunked body; `implements NestModule` is type-level; the `@All("export")` fallback is redundant with `@All(":ref")`, same 405 and Allow on five methods; the guard binding moved in the providers list changes nothing because only order inside one token counts). Seven runs (three killed, four hung) left temporary folders that the script removed (34 each in three of them); processes left: none. The Lab A scripts read the live tree and now carry a note that their saved outputs are the Lab A record.
- **D199** (2026-12-30, Section 5.5.12) The demo (`lab-b-demo.sh`, ports 3745 and 3746; 3747 checked free) polls `/livez` for readiness so that no `handled` row belongs to the poll; it shows the echoed or generated request id, `Allow` on every 405 (`POST /health` and `POST /orders/PO-1` with a broken body are 405, not 400), BAD_JSON on `POST /orders`, and a 413 with `BODY_LIMIT_BYTES=200`. A first run of the scratch experiment that swaps the interceptors matched the import line instead of the provider line and the recording test passed; the script now matches `useClass: LoggingInterceptor` and the saved run shows Lab A's six test files passing (24 tests) and `pipeline-order` failing.
- **D200** (2026-12-30, Section 5.5.12) Glossary: `@All()` fallback (405), `BODY_LIMIT`, recording test, route-scoped body parser added; the `MethodNotAllowed` row now points to this section. Not run, so not stated: a recording of the filter on an interceptor error other than the pipe's 400, class middleware in the lab (D170: functional only), and the `HEAD` and `OPTIONS` rows of the 5.4.12 differences table.

- **D201** (2026-12-30, Section 5.5.13) One example, `clinic.mts` (Nest, port 0, two identical runs): five symptoms printed as `label path status detail`. Run results: `@UseGuards` on `Shut` 403 and `Plain` 200; `forRoutes(Plain)` header absent on `/nowhere` (404) while `"{*splat}"` set it; `useGlobalGuards` 403 in the real app and 200 in a testing app of the same module; `useGlobalFilters(AnyHttp, All)` answered by `All`, `(All, AnyHttp)` by `AnyHttp`; `overrideGuard(Deny)` on `APP_GUARD useClass` 403, `useExisting` plus `overrideProvider` 200. The plan's case c used `main.ts`'s `useGlobalGuards` against a testing module (as run), the filter case uses `useGlobalFilters` (not `APP_FILTER`, run in 5.5.9). Interceptor-without-`handle()`, pipe-returns-`undefined` and `timeout` warnings are cross-references, not re-run here; "Fix" lines are advice except where a fix row is printed. The plan's mention of 404-with-no-token and 400-before-guard (R4) is left to 5.5.4. Fixes in the clinic use no acme-orders code. No glossary term is owned by this section. 216 prose words (target 230).

- **D202** (2026-12-30, Section 5.5.14) Exercises: six, self-contained (no import from acme-orders, because `rootDir` of the examples build is `examples/`): `ex-public` (a guard with `getAllAndOverride`, a Bearer prefix and a method mark that overrides a public class), `ex-order` (three predictions checked against a recording of the real app: a pass, a controller-guard refusal, a pipe error; the run confirmed the first belief), `ex-envelope` (`map` and a short-circuit with `of`), `ex-refpipe` (a coded `PipeTransform`), `ex-domain` (`@Catch(OutOfStock)` to 409 without the message), `ex-deadline` (`timeout` to 503, the handler finishing late). Files: `examples/5.5/exercises/` and `examples/5.5/solutions/` as in 5.4; the plan's `ex-` names `public`, `order`, `envelope`, `ref-pipe`, `domain-filter`, `deadline` became `ex-public` ... `ex-domain` and `ex-refpipe` (directory names without hyphens inside, to match `check-<name>.mjs`). Mutants: 183 candidates (`mutate.mjs` on the six solutions plus 77 hand-written), 29 skipped, 154 run, 137 killed (132 by a check, 5 by the type check only), 0 hung, 17 survived, two runs identical; a first run (4 more survivors) led to stronger checks (a `Bearer-tok-ana` header, bodies of the routes the check had never read, a 60 ms handler, an array for the pipe) and to removing dead `void` lines from three solutions; the 17 survivors have reasons: not observable (the order check reads the recording, not the status; counters reset by the check; an error name), not covered by an input (millisecond neighbours of 30, 60 and 150), unreachable (a value a cut handler never sends), the order of two bindings under different `APP_*` tokens (the Lab B survivor class), and one regex equivalent on a probed set. A first timing flaw is recorded: the handler of one `ex-deadline` test was still running in the next, so the check waits 200 ms before it resets the counters. No glossary term is defined here. Not run, so not stated: a guard of a controller in the guard test of `ex-public` with `getAllAndMerge` (a mutant only), the `AbortSignal` fix of the deadline.

- **D203** (2026-12-30, Section 5.5.15) One example, `examples/5.5/quiz/quiz.mts` (Nest, port 0, two identical runs, `probe-quiz.sh`), self-contained like 5.4's quiz: nine items, one output line each, nothing printed that varies. Results: item 1 order of a middleware, an `APP_GUARD`, an `APP_INTERCEPTOR` and an `APP_PIPE` on one request; 2 a guard returning `false` is 403; 3 a bare `UnauthorizedException` thrown in a guard is 401 (first run of the plan's P4 case without a body); 4 an unknown path with a global guard and no token is 404; 5 `getAllAndMerge` gives `["staff","shopper"]` (method then class); 6 `retry(2)` runs a failing handler 3 times; 7 with `useGlobalFilters(new Specific(), new CatchAll())` the catch-all answers an `HttpException` (D168); 8 `overrideGuard` on `APP_GUARD` `useClass` leaves 403 (D173); 9 four of six parameters reach a global `APP_PIPE` (two `@Req()` are skipped, `@Verb()` is piped as `custom`). The numbering is stable for the key; `examples/5.5/quiz-answers.md` lists the answers and which sections and interview notes the key must cite. The quiz's `Specific` and `CatchAll` filters send plain text; the interview note 10 uses D172.

- **D204** (2026-12-30, Section 5.5.16) The key is built by `build-key.mjs` from `examples/5.5/key-template.md` and is 1,397 prose words (plan 1,400, hard stop 1,450); the chapter draft is 5,945 prose words (below the 6,300 pre-review limit). Ten interview notes are 100 to 104 words by the D44 count. Quiz answers are the saved `quiz-output.txt` (two identical runs) with one line each and six evidence lines from the chapter's saved outputs. Exercise solutions are printed from `examples/5.5/solutions/` with the checks sliced from `exercises-output.txt`; mutants 154 run, 137 killed, 17 survived. Further reading: `examples/5.5/probe-reading.sh` (two identical runs) fetched the RxJS and Nest READMEs (200); rxjs.dev and docs.nestjs.com returned 000 (blocked), so those pages are listed as recalled, verify at. No new glossary term; the 5.4 key's "what we did not verify" items on guards and global pipes are paid (5.5.4, 5.5.8, 5.5.10).

- **D205** (2026-12-30, Chapter 5.5 review fixes) F-1: a closed section may not print a live `acme-orders` file that a later chapter changed. `examples/5.5/chapter-state/before-lab-b-nest-host.mts.txt` (Lab A's file, `git show 4f306e4`) is what 5.4.12 prints (template re-targeted, section rebuilt, no prose change). Guard (author decision, recommended option): `check-blocks.mjs` of 5.1 to 5.5 carry `closedAt`, the last commit of their chapter (`cea71b8`, `6b9712a`, `26849b0`, `c9231b8`, `null` for the open 5.5), and report a printed `acme-orders/` block (file or excerpt) that is not the file at that commit or a chapter-state copy. Tested by restoring the old 5.4.12 text (one problem, then none). Amends D169 ("5.4.12 is not edited": its printed copy now keeps the old host through a re-target, as the plan said it would).
- **D206** (2026-12-30, Chapter 5.5 review fixes) F-2 (author decision, recommended option): `examples/5.5/lab-b-differences.mts` is the 5.4.12 table at the end of Lab B, the Nest requests carrying `Bearer tok-ana` (the Part 04 server's none); two saved runs equal; three DIFF rows (`HEAD /health` 405 against 200, `GET /orders` 405 against 200, `DELETE /orders` `Allow POST` against `GET, POST`). 5.5.12 prints it and corrects 5.4.12's sentence (it expected `HEAD /health` and `DELETE /orders` to close; they stay). D177 stands as a run. The 5.4 script's header says it reproduces only at the Lab A tree.
- **D207** (2026-12-30, Chapter 5.5 review fixes) F-3 (author decision, recommended option): wording only. "Fail closed" covers a missing login, not a missing role: a route with no `@Roles` is open to any known token (the printed run shows `/orders/who tok-bo -> 200`). No guard code changed.
- **D208** (2026-12-30, Chapter 5.5 review fixes) F-11 (author decision, recommended option, placed in Lab B): `defaultCode(status)` in `known-error.mts` maps a bare exception by class (401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 405 `METHOD_NOT_ALLOWED`, 5xx `INTERNAL`, other `BAD_REQUEST`), with two tests (bare 401 and 403; bare 405, 499, 500, 503). It is Lab B's change, not Lab A's, because 5.5.11's saved outputs and the `git archive 4f306e4` instruction describe commit 4f306e4; 5.5.11 prints Lab A's two files from `chapter-state` copies. The Lab B mutant set adds the function (from its comment line, `MUTATE_MIN_LINE`) and two hand-written call-site mutants; the first run left three survivors at the 500 boundary, so the test gained a 499 and a 500 case and all three die.
- **D209** (2026-12-30, Chapter 5.5 review fixes) F-17 (author decision, recommended option): `contract.test.mts` counts the apps the suite starts (one per case) and ends with a test that asserts 29; the suite file is unchanged, so the line numbers of the Lab B mutants and hang probe stay. `features.auth => false` is killed; the Lab B survivors are 10. `test:nest` is 100 (was 97), `npm test` 669 then 100 (769 in all). Lab B saved outputs re-run: tests, scratch, demo, repeats (ten idle, ten loaded), checkpoint, diff, mutants (150 generated, 18 skipped, 132 run, 116 own, 2 other, 4 hung, 10 survived, two runs equal), survivors, hang.
- **D210** (2026-12-30, Chapter 5.5 review fixes) F-18 / D183 (author decision, recommended option): one sentence of 16 words in the `::: version` box of 5.4.2 ("Declaration order is the default: 12.8.0 also has `routeResolutionStrategy` and `routeConflictPolicy`, off by default (Section 5.5.2)"); 5.4.2 is 361 of 367 words; no erratum.
- **D211** (2026-12-30, Chapter 5.5 review fixes) Other choices. F-5 is a run (`middleware.mts` counts warnings of a `ConsoleLogger` subclass for `"*"` and `"{*splat}"`: 0 each), not a hedge. F-13: the `main.ts` row of `binding.mts` was removed (an unguarded module proves nothing); the clinic carries the point. N-2: `interceptors.mts` no longer prints an always-true flag. F-12: only two of the four rows the review named were out of order (`role metadata` and `@SetMetadata` follow "re" alphabetically); two rows added. N-6 done for `ex-public` only (5.5.14 at its 140 ceiling). Prose: chapter 6,170 words (limit 6,950), key 1,430 (hard stop 1,450), 5.5.12 418 of 421, 5.5.11 425 of 432. The first `run-nest-example` after adding `lab-b-differences.mts` failed (rootDir) and left emitted `.mjs` files in `acme-orders`; they were removed and `examples/tsconfig.nest.json` excludes the file like its 5.3 and 5.4 twins.

## 2026-12-30: Chapter 5.6 plan (Configuration, Request Context & Multi-Tenancy; approved automatically by standing delegation)

- **D212** (2026-12-30, Chapter 5.6 plan) 16 files, nine core sections, 6,170 planned prose words (non-key 4,770 expected at 90 to 95%; key 1,400, hard stop 1,450; about 650 words left for the fix pass), under the author's 6,200 cap and the Part plan's 6,400.
- **D213** (2026-12-30, Chapter 5.6 plan) The lab replaces the plain `CONFIG` provider by `ConfigModule` (deviation from Part plan section 6 row 5.6 and section 8, which kept `@nestjs/config` in `examples/5.6/`; the author's brief for this plan asked for it). `CONFIG` is `useExisting: getConfigToken("core")`, so no consumer changes (prototype: 121 of 121 at the time).
- **D214** (2026-12-30, Chapter 5.6 plan) `ConfigModule` is configured hermetically: `ignoreEnvFile`, `skipProcessEnv` and `load` closures over the host's `env`, because the probe showed validated values written into `process.env` and `get` falling back on it. Validation is Zod inside the namespaces and throws Part 04's `ConfigError`, which propagates as the original class, so exit code 2 stays.
- **D215** (2026-12-30, Chapter 5.6 plan) `@nestjs/config` 12.1.2 is an exact root devDependency (added by this plan; the install pruned 212 extraneous packages that were not in the lockfile, typecheck of the examples still `ok` x3) and an exact dependency of `acme-orders` (added by the Lab A writer). `nestjs-cls` 7.1.0 is named and run once in a probe, never a dependency.
- **D216** (2026-12-30, Chapter 5.6 plan) Tenant partition: a key prefix `<tenant>:<ref>` over the one borrowed `OrderStore`, behind `TenantOrders implements OrderRepository` (the only injector of the raw store tokens); not a directory per tenant (the borrowed-store flow of 5.3 to 5.5 stays; 5.7 replaces it with a port). File named `tenant-orders.mts`, not `tenant-store.mts`.
- **D217** (2026-12-30, Chapter 5.6 plan) The tenant is resolved by a second global guard from the verified principal; an empty ALS box is made by a middleware (`TenantBox`, mounted by `TenantModule`) and filled once by the guard (an interceptor's `als.run` does not reach the filter, a request-scoped constructor runs before the guard). `x-tenant-id` is a claim that must agree (403 `TENANT_MISMATCH`); a tenant not in the registry is 403 `TENANT_DISABLED`.
- **D218** (2026-12-30, Chapter 5.6 plan) Public routes have no tenant: `current()` fails closed (throws `TenantNotResolvedError`); `peek()` serves logs and defaults.
- **D219** (2026-12-30, Chapter 5.6 plan) The tenant of an order body is data, not authority; the contract suite's `"t1"` body stays untouched.
- **D220** (2026-12-30, Chapter 5.6 plan) The per-tenant setting is `timeoutMs` only; the registry comes from `TENANTS_JSON` or a two-tenant default; the id regex is `^[a-z][a-z0-9-]{0,31}$` (a dotted id breaks `ConfigService.get` paths, probe P3).
- **D221** (2026-12-30, Chapter 5.6 plan) `Scope.REQUEST` is built as a test fixture; its cost is measured in `examples/5.6/` with the sequential median loop (and `server/bin/load.mts` for the longest chain only, which cannot separate small effects). The book states the order and never a duration as a fact; no test asserts a duration.
- **D222** (2026-12-30, Chapter 5.6 plan) `nestjs-cls` is named and shown by one probe run only (30 of 30 concurrent requests correct).
- **D223** (2026-12-30, Chapter 5.6 plan) A new stub fixture `tok-gus` (t-globex, staff) joins `tok-ana` and `tok-bo`; a fixture, never a credential.
- **D224** (2026-12-30, Chapter 5.6 plan) Target +23 tests (`test:nest` 100 to 123, 0 skipped); the shared suite file is unchanged; Nest's `contract.test.mts` wraps one fixture (a fixture that fakes the export stream bypasses the tenant layer). Part plan said +26.
- **D225** (2026-12-30, Chapter 5.6 plan) `TenantModule` is `@Global`; `TenantOrders` is provided by `OrdersModule` (pipeline tests have no `StoreModule`); the export stream is opened lazily (an eager `createInterface` on a fast in-memory stream lost lines).
- **D226** (2026-12-30, Chapter 5.6 plan) Mutation plan: about 60 lab mutants and about 30 exercise mutants; the probe's 22-mutant forecast (18 killed, 4 survivors, then 22 of 22 after sharpening) is a forecast only.
- **D227** (2026-12-30, Chapter 5.6 plan) `Scope.REQUEST` consequences are taught from runs: the global-enhancer boot error, the rebuilt unrelated controller when both enhancers are request-scoped, the constructor before the guard, `onModuleInit` never run for a dependent provider.
- **D228** (2026-12-30, Chapter 5.6 plan) Probe scripts (`run-probes.sh`, `mutants.sh`) and outputs are saved under `examples/5.6/plan-probes/`; the timing output `07` is machine-dependent and excluded from the identical-twice rule.
- **D229** (2026-12-30, Chapter 5.6 plan) The root `package.json` and `package-lock.json` change in the plan commit (D215) is the only change outside `course/` and `examples/5.6/`.
- **D230** (2026-12-30, Section 5.6.1) The 5.6 build machinery (`build-section.mjs`, `build-key.mjs`, `check-blocks.mjs`, `samples.mjs`, `templates/`) is copied from 5.5 by the writer of 5.6.1, and 5.6 is registered in `examples/tsconfig.json` (exclude), `examples/tsconfig.nest.json` (include) and `scripts/typecheck-examples.mjs` there (the plan left this to 5.6.2; `tsconfig.nest.build.json` extends the nest config). `check-blocks.mjs` reads the chapter-state folders of 5.1 to 5.6 and keeps `closedAt = null` while 5.6 is open. The version box lists `@nestjs/config` 12.1.2 from `probe-versions.sh` (two equal runs); `nestjs-cls` is named only.
- **D231** (2026-12-30, Section 5.6.2) The example runs `validate` as `loadConfig` of `examples/4.8/config-schema.mts` over `{ ...raw, ...fixture }`, so the run does not depend on the host environment; validated keys written into `process.env` are deleted in `finally` (the leak itself is 5.6.4). Long Nest messages are folded by a helper at 80 columns so a printed line stays within 90. `config-refuse.mts` exits 2 and `probe-config-module.sh` appends the `exit` line. `examples/5.5/check-blocks.mjs` `closedAt` is set to 66e3a9b (Chapter 5.5 closed). The root `node_modules` was incomplete (`append-field` missing); `npm ci` restored it, no tracked file changed.
- **D232** (2026-12-30, Section 5.6.3) `register-as.mts` uses `ConfigModule.forRoot({ ignoreEnvFile: true, load })` with no `process.env` read or write, so it needs neither `skipProcessEnv` (taught in 5.6.4) nor a `finally` cleanup. The plan's "typed `any`" claim is shown by a misuse that compiles and throws at run time (`get<T = any>` takes its type from the call site, so an annotated variable is not a proof). `load` takes the namespaces inline in each `forRoot` call: a helper typed `ReturnType<typeof registerAs>[]` does not type-check in 12.1.2. The alias point (`CONFIG` as `useExisting`) is stated without a run and points to the lab (5.6.11). Step 8's alias row and the `forFeature` run are one sentence each (plan trim 6).
- **D233** (2026-12-30, Section 5.6.4) One example, `layers.mts`, with a temporary file and a snapshot of `process.env` that `restore()` puts back after every run and in `finally`; it prints no path. Runs of 12.1.2 differ from the plan in one point: **`skipProcessEnv: true` does not stop the write of `validate`'s result into `process.env`** (skip plus `validate` still left `LEAK` after `app.close()`); only a `load` closure left nothing. The section therefore names `validate` as the leaking path and the three options as the fix (the plan said the options together fix it, which the runs support). The plan's "flag" layer is not run: the table compares the file, the real environment and the `env` argument. `.env` as not a secrets store points to 3.11.4. The `override` and `$5` rows are one sentence each (plan trim 2). 295 prose words (target 320, ceiling 346).
- **D234** (2026-12-30, Section 5.6.5) One example, `request-context.mts`, merges the plan's P5 runs A, B and D (the chain, the global-guard boot error and both enhancers scoped, constructor before guard); the dependent provider's `onModuleInit` run (P5 C) is left out to fit 380 words and is not claimed. `nestjs-cls` rests on the saved plan probe P11 (not a book example). Table columns are cost, where a mistake shows, coupling (the plan's "reach to filters" was not run for a request-scoped provider, so it is not claimed). The example uses plain constructors (`erasableSyntaxOnly` forbids parameter properties) and a folding helper at width 70. 368 prose words (target 380, ceiling 410).
- **D235** (2026-12-30, Section 5.6.6) One example, `scope-cost.mts` (600 requests, 200 warm-up, 5 rounds, order alternated), prints deterministic constructor counts per request (0, 0, 3, 7, 22: chain length plus `Scoped` plus the controller) and the order of the medians; durations are never printed or quoted. The order `als < baseline < request-1 < request-5 < request-20` held in both runs, so the plan's `baseline <= ALS` is not claimed: `als` ahead of `baseline` is taught as noise (the step 7 trap), with per-round win counts that differ by a round between runs (`probe-scope-cost.sh` prints the diff, does not fail on it). `server/bin/load.mts` is not run (plan trim order 3) and not claimed; `acme-orders` untouched. 319 prose words (target 330, ceiling 356).
