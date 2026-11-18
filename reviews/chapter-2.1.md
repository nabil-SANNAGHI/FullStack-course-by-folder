# Review — Chapter 2.1 React's Mental Model: Components, JSX & Rendering

Reviewed 2026-11-18 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3) against
course/brief.md, course/style-guide.md, course/plans/chapter-2.1.md and
course/plans/part-02.md, applying .claude/skills/review-section/SKILL.md to all 13
sections.

Verdict: ready after the fixes below are decided. Mechanics (outputs, code, checks) are
clean; the open items are about depth.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.1.1 = items 1-2, 2.1.2-2.1.6 core,
  2.1.7 lab, 2.1.8 clinic, 2.1.9 exercises, 2.1.10 interview, 2.1.11 quiz, 2.1.12
  summary/cheat sheet/further reading, 2.1.13 Answer Key). Pass.
- Interview: 8 questions, each with model answer and follow-up; follow-up notes in
  2.1.13. Count passes (8-12); depth does not (see below).
- Quiz: 9 questions, no answers in 2.1.11; all 9 answered with explanations in 2.1.13.
  Pass.
- Exercises: 3 tiers, every one has a full solution with real output in 2.1.13. Pass.
- Prose words: 6,278 (after fixes), within 5,500-7,000 and the plan's 5,500-6,600.
  Per-section deviations above 10%: 2.1.1 495 vs 400 (+24%), 2.1.5 760 vs 700 (+9%).
  Acceptable at chapter level.
- Lab: every file in plan section 3 exists; package.json deps and scripts match;
  `npm run typecheck` exit 0, `npm test` 6/6 pass, `npm run build:web` succeeds. Pass.
- check-refs: 73 references, 0 broken, 30 forward (planned chapters). Pass.
- check-book: 13 files, no problems. typecheck:examples: ok.
- Lists/tables (non-code lines): 2.1.1 16%, 2.1.2-2.1.8 0-5%, 2.1.10 14%. The quiz,
  summary and Answer Key exceed 25% but are not teaching sections (numbered
  questions/answers and the further-reading list). No tables. Pass.

## Outputs re-run

Every `$ ` command in the chapter was re-run from its documented folder and diffed.

- 23 example commands (examples/2.1/**, quiz, solutions, both NODE_ENV=production
  runs): all match, except timing values in test reports (stated as varying).
- acme-orders: `npm pkg get ...`, `npm run typecheck`, `npm test`, `npm run build:web`:
  all match (durations and build time vary, as the text says; bundle hash and sizes
  identical).
- 2.1.8 tsc output: matched (fold's trailing spaces trimmed, per decisions.md).
- All 32 file-titled code blocks are identical to the files on disk.

## Fixes applied (meaning-preserving)

1. 2.1.4 (known item): the tsc error for assigning to a `Readonly` prop was quoted from
   a deleted scratch file. Saved as examples/2.1/broken/props-readonly-assign.tsx,
   re-captured with `npx tsc -p examples/2.1/broken | grep props-readonly | fold -s -w
   90`. Real error: TS2540 "Cannot assign to 'label' because it is a read-only
   property." The wording matched the old quote; the prose quote is replaced by the
   file and the real output block (style guide section 9).
2. 2.1.8: because examples/2.1/broken/ now holds two files, the command became
   `npx tsc -p examples/2.1/broken | grep lowercase-component | fold -s -w 90`, so its
   output stays exactly as printed; one clause added to the explanation of the pipe.
3. Reflowed three badly wrapped paragraphs (2.1.2 last paragraph, 2.1.3 last
   paragraph, 2.1.4 walkthrough).

## Depth assessment (honest)

The core sections (2.1.2-2.1.6) touch all 9 teaching steps, but at 560-760 words each,
steps 6-9 are compressed, often into one closing paragraph.

- 2.1.2: motivation, intuition, definition and smallest example are good. Internals are
  thin (no `$$typeof`, no word on why elements are cheap). No realistic Acme example.
  Step 7 has no broken code or debugging walkthrough (deferred to 2.1.4). Steps 8-9 are
  one paragraph each; security is deferred, not addressed.
- 2.1.3: strongest section. Real compiler output, the `0` pitfall with
  symptom/diagnosis/fix, escaping with real output. Thin: internals of `jsx()` (key
  passed separately, `jsxs` for static children), trade-offs (2 sentences).
- 2.1.4: solid steps 1-7 with both builds shown. Thin: trade-offs; step 9 is three short
  sentences; no realistic production example beyond Card.
- 2.1.5: good motivation, figure, real node-identity proof, server vs client. Step 7 is
  prose only (no broken example of its own). Batching and why commit is synchronous are
  absent; step 9 is one sentence.
- 2.1.6: good: impure and pure versions, dev and production runs. Trade-offs and
  testing implications are two sentences; React 19's double-render details (which
  result is kept) are correctly called an implementation detail.
- None of the core sections says explicitly when a step does not apply (style guide
  section 2 requires one sentence).

Interview section: not senior-level. Model answers are 2-4 sentences, follow-ups are
answered in one line in 2.1.13, and the questions are the ones a mid-level candidate
already knows. Missing senior probes: virtual DOM (named in the plan, absent from the
chapter), `$$typeof` and JSON injection, `jsx` vs `createElement` (key extraction),
hydration mismatches and their cost, why render must be idempotent for concurrent
rendering, re-render cost of a whole subtree, multiple roots vs one root.

Root cause: the 6,000-word budget for a chapter with five core concepts plus a full
lab. The chapter is at 6,278 of a 6,600 cap, so deepening needs a budget decision.

## Needs author decision

1. Depth of core sections (2.1.2-2.1.6). Proposal: raise the 2.1 budget to 7,000 (the
   chapter maximum; record in decisions.md and part-02.md section 7) and spend ~700
   words: 2.1.2 add `$$typeof` (internals) and a one-paragraph Acme example plus a
   short "does not apply" line for security; 2.1.3 add `jsx(type, props, key)` and
   `jsxs`; 2.1.5 add batching of several root.render calls in one act, with real
   output; each core section ends with one sentence for any step that does not apply.
2. Interview section is not senior-level. Proposal: grow to 10-11 questions with
   120-180-word model answers; add "What is the virtual DOM, and is it why React is
   fast?", "Why does a React element carry `$$typeof`?", "What happens on a hydration
   mismatch?"; move the follow-up answers from one line to 2-3 sentences. Costs about
   +600 words, so it depends on item 1 (or on trimming 2.1.1 by ~90 words to its
   400 budget).
3. `tsx` (the loader in every `node --import tsx` command) is never introduced. First
   use: 2.1.2 line 39. Proposal: one sentence before the first output in 2.1.2: "The
   examples run with tsx, a loader that compiles TypeScript and JSX as Node.js imports
   each file, because Node's built-in type stripping cannot run .tsx files."
4. "Virtual DOM" is listed in the plan (2.1.2 forward references) but never named.
   Proposal: in 2.1.2's trade-off paragraph, after "reconciliation (see Chapter 2.2)",
   add "; the tree of elements is what people call the virtual DOM".
5. 2.1.13 Guided solution paraphrases a compiler error ("`"error"` is not assignable to
   `"info" | "warning"`") without a saved file. Proposal: add
   examples/2.1/broken/badge-tone.tsx and show the real output of `npx tsc -p
   examples/2.1/broken | grep badge-tone | fold -s -w 90` (same pattern as 2.1.4),
   or reword so it is clearly prose, not a quoted error.
6. acme-orders/web/src/domain/money.test.ts (and the book copy in 2.1.7) writes the
   literal `¥` in a string. Style guide section 8 asks for special characters as
   escapes. Proposal: `"¥1,500"`, or record in decisions.md that currency symbols
   are allowed literally.
7. 2.1.5 states "One root per app is the norm" as fact. Proposal: "I recommend one root
   per app, because ..." (style guide section 1, opinions with reasons).
8. 2.1.1 is 495 prose words against a 400 budget. Proposal: trim the scenario's second
   paragraph, or accept and record the deviation.

## Resolution of author decisions

Decided in course/decisions.md (2026-11-18, "Fully automatic mode for Part 02; Chapter
2.1 review decisions"); applied 2026-11-18. Chapter total after the changes: 6,962
prose words (limit 7,000).

1. Applied (decision 1). Core sections 2.1.2-2.1.6 now give steps 7-9 their own
   subsections. 2.1.2: stale-element mistake with broken code, symptom, diagnosis and
   fix (element-snapshot.tsx); `$$typeof` internals and JSON injection
   (element-typeof.tsx, version note); trade-offs and security/testing paragraphs.
   2.1.3: `jsx(type, props, key)` and `jsxs` with compiler output (jsx-key-jsxs.tsx);
   trade-offs and performance/security/testing split. 2.1.4: separate trade-offs and
   performance/security/testing subsections; spreading untrusted props
   (props-spread.tsx). 2.1.5: a root per update as a second broken example with real
   output (root-twice.tsx); performance, security ("no implications of its own") and
   testing sentences. 2.1.6: performance (dev timings), security (does not apply) and
   testing. Batching was not added: the Part plan gives it to Chapter 2.3.
2. Applied (decision 2). 2.1.10 has 10 questions with longer model answers (new: 9
   `$$typeof`, 10 calling `root.render` again); 2.1.13 has 10 interview notes.
3. Applied (decision 3). tsx is introduced in 2.1.2 before the first output, with the
   real ERR_UNKNOWN_FILE_EXTENSION from running a .tsx file with plain `node`.
4. Declined (decision 4): "virtual DOM" belongs to Chapter 2.2.
5. Applied (decision 5). examples/2.1/broken/badge-tone.tsx with real TS2322 output in
   2.1.13; the paraphrase was removed.
6. Applied (decision 6). money.test.ts writes the yen sign as `"¥1,500"`; the book
   copy in 2.1.7 matches the file byte for byte; `npm test` 6/6 pass.
7. Applied (decision 7). 2.1.5: "I recommend one root per app, because ..." with the
   reasons (one tree shares props; one render/unmount manages it).
8. Declined (decision 8): 2.1.1 kept at 495 words; the chapter budget was raised.

Checks after the changes: check-book no problems; check-refs 0 broken;
typecheck:examples ok; acme-orders `npm run typecheck` exit 0 and `npm test` 6/6 pass;
every `$ ` command in 2.1.2-2.1.6 and 2.1.13 re-run and identical.
