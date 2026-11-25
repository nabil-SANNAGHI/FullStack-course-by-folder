# Review — Chapter 2.10 Performance: React Compiler, Memoization & Profiling

Reviewed 2026-11-25 (Node.js 26.13.1, React 19.3.1, TypeScript 6.0.3, happy-dom 21.0.4,
babel-plugin-react-compiler 1.0.0, @vitejs/plugin-react 6.3.0, @rolldown/plugin-babel
0.3.1, @babel/core 7.29.13, Vite 8.3.8) against course/brief.md, course/style-guide.md,
course/plans/chapter-2.10.md and course/plans/part-02.md, applying
.claude/skills/review-section/SKILL.md to all 14 sections. Fully automatic mode
(course/decisions.md 2026-11-18): every finding below was decided by Claude, applied or
declined, and logged in course/decisions.md (2026-11-25, "Chapter 2.10 review").

Verdict: ready. Status set to complete.

## Chapter-level checks

- Anatomy: all ten items present and in order (2.10.1 = items 1-2, 2.10.2-2.10.7 core,
  2.10.8 lab, 2.10.9 clinic, 2.10.10 exercises, 2.10.11 interview, 2.10.12 quiz,
  2.10.13 summary/cheat sheet/further reading, 2.10.14 Answer Key). Pass.
- Interview: 10 questions with model answers and one follow-up each; 10 follow-up notes
  in 2.10.14. Pass.
- Quiz: 9 questions, no answers in 2.10.12; all answered in 2.10.14, the three code
  questions with re-run output (q1 uncompiled and compiled). Pass.
- Exercises: 6 (2 per tier), each with a full solution under examples/2.10/solutions/
  and real output in 2.10.14. Pass.
- Prose words: 6,995 after the fixes (was 6,551), within 5,500-7,000. Changed sections:
  2.10.2 601, 2.10.3 550, 2.10.4 557, 2.10.5 592, 2.10.6 500, 2.10.7 544, 2.10.8 647,
  2.10.14 767 (core sections pass their plan ceilings on purpose, for steps 7-9, as in
  earlier reviews); 2.10.11 stays at 1,050.
- Lab: matches plan section 3 and part-02.md row 2.10 (deviations already logged for
  2.10.8), plus the formatter cache (item 2). `npm test` and `npm run test:compiled`
  96/96, `npm run typecheck` exit 0, `npm run build:web` and `build:web:profiling`
  identical sizes and hashes across two builds (duration aside).
- Lists/tables (non-code lines): 2.10.1 19%, 2.10.4 10% (one comparison table), 2.10.7
  10% (one comparison table), 2.10.13 12%, all others 0%.
- Facts, fetched 2026-11-25: react.dev Profiler (three phases; baseDuration sums each
  component's most recent render; profiling disabled in production; each Profiler adds
  CPU and memory overhead), memo (optimization not guarantee; context still re-renders;
  deep `arePropsEqual` can freeze the app; with the compiler `memo` can be removed
  safely), useMemo (Strict Mode double call; cache dropped on file edit or a suspend
  during first mount; `console.time`, about 1 ms; throttling and production builds),
  React Compiler introduction (keep useMemo/useCallback or test before removing; new
  code relies on the compiler), installation (compiler must run first; "Memo" badge
  with a sparkle; `react/compiler-runtime` import), target (React 17/18 need
  react-compiler-runtime, 19 none), compilationMode (four values, `all` not
  recommended), panicThreshold (three values, `none` for production);
  @vitejs/plugin-react README (`reactCompilerPreset` through @rolldown/plugin-babel;
  native `compiler` option experimental, oxc-transform-react). Installed sources:
  babel-plugin-react-compiler/dist/index.js line 107245 builds the CompileSkip reason;
  index.d.ts CompileSkipEvent `reason: string`, CompileErrorEvent `detail` with
  `reason`/`description`. The 2.10.6 vite.config snippet type-checks against the
  installed acme-orders packages (strict, nodenext).
- check-book: 130 files, no problems. check-refs: 0 broken (91 forward).
  typecheck:examples: ok.

## Outputs re-run

Every `$ ` command in the chapter was re-run by script from the repository root (lab
commands from acme-orders/) and diffed, twice after the fixes: 55 of 55 node, tsc and
test commands matched in both runs. The remaining lab blocks differ only where the book
says so: build durations ("built in"), the trailing blank line of `npm run typecheck`,
and the first `npm run build:web`, which shows the state after Step 5 (without the
compiler); it was re-created by building with the Babel plugin temporarily removed from
vite.config.ts, twice, identical. The two npm installs were not re-run (no package
changes). 56 file-titled blocks are identical to their files and every excerpt line is
in its file (58 blocks); the two `// snippet:` blocks are labeled as such.

## Findings and decisions

1. Resolved, kept (item a, `[object Object]`). The string is the compiler's, not ours:
   babel-plugin-react-compiler 1.0.0 dist/index.js line 107245 logs CompileSkip with
   ``reason: `Skipped due to '${directives.optOut.value}' directive.` ``, where
   `optOut` is a Babel `Directive` node whose `value` is a `DirectiveLiteral` node, so
   the template prints `[object Object]`. show-compiled.mts and compiler-audit.mts print
   `event.reason` (typed `string`) unchanged. Applied: 2.10.6 now says this instead of
   only "1.0.0 prints the directive as `[object Object]`".
2. Applied (item b, formatter per call). acme-orders' `formatMoney` built a new
   `Intl.NumberFormat` per call, the exact mistake Section 2.10.9 teaches. money.ts now
   keeps one formatter per locale and currency in a module Map (a throwing constructor
   caches nothing); money.test.ts adds "builds one formatter per locale and currency,
   then reuses it" (counts constructor calls with `t.mock.method`, Section 2.4.7; fails
   against the old code). The lab (Step 5) shows both excerpts; test outputs, test
   count (96, "ten new"), and the three build outputs re-pasted; the compiler now adds
   8.84 kB (was 8.83). Chapter 2.1's money.ts block stays a snapshot of that chapter.
   2.1.13's examples that import formatMoney re-run: unchanged apart from durations.
3. Applied (timings). The lab printed raw test durations, including a 5,000-row test's
   milliseconds: Step 4's command, `npm test` and `npm run test:compiled` now strip
   them with the answer key's `sed`/`grep`, and the text says why.
4. Applied (accuracy, 2.10.6). "Keep existing memo, useMemo and useCallback" lumped
   `memo` in; react.dev's memo page says `memo` can be removed safely with the
   compiler, and the introduction's advice covers useMemo/useCallback. Interview Q8
   reworded the same way at the same word count.
5. Applied (no emojis). 2.10.14 interview note 8 had a literal sparkle emoji; now "a
   "Memo" badge with a sparkle". It also said the bundle's modules import
   `react/compiler-runtime`; a bundled chunk has no such import, so it now cites
   show-compiled.mts's output.
6. Applied (format). Five prose lines of 112-134 characters in 2.10.3, 2.10.4 and
   2.10.6 re-wrapped.
7. Applied (depth, 2.10.2 step 7-8). Second mistake: reading `actualDuration` alone;
   compare with `baseDuration` of the same commit (react.dev's definition). Trade-off:
   the Profiler API must be placed in advance; DevTools sees every component.
8. Applied (depth, 2.10.3 step 7). Third mistake: a deep `arePropsEqual` (react.dev
   warning), diagnosis with `console.time`, fix.
9. Applied (depth, 2.10.4 steps 3, 7, 9). Cache also dropped when the component
   suspends during its first mount; useCallback's stale closure; tests must check the
   result after a dependency changes, not only counts.
10. Applied (depth, 2.10.5 steps 7, 9). Debugging walkthrough (`fnLoc`, reason, `_c(`
    after the fix; no event means not a candidate); security (caches what renders,
    not what), why compiled and uncompiled test runs both matter.
11. Applied (depth, 2.10.6 step 8). Why production keeps `panicThreshold: "none"` and
    how the lab still notices new skips (logger events as a test).
12. Applied (depth, 2.10.7 step 9). Windowing limits DOM nodes, not data (server-side
    pagination, Chapter 7.2); windowing is not access control.
13. Declined. Lengthening interview answers: all ten give measurement, mechanism,
    example file and limit; the section is at its 1,050 ceiling and the chapter at
    6,995.
14. Declined. Stripping "built in" durations from the build outputs: the text states
    that durations vary, and the sizes and hashes are the evidence.
15. Declined. Updating Chapter 2.1's full money.ts block: it is that chapter's snapshot
    (Chapter 2.3 already extended the file by excerpt); Chapter 2.10 shows the change
    as excerpts.
16. Declined. A "store the first index instead of scrollTop" variation in 2.10.7: it
    would be a performance claim without a saved, measured example, and no budget is
    left for one.
