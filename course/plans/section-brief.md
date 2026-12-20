# Section writer brief (Part 04; shared rules)

Context: course-book in /home/user/FullStack-course-by-folder, branch
claude/part-04-nodejs (stay on it; never read or use origin/deepiaworkflow).
One section per agent. Read: CLAUDE.md, course/style-guide.md section 2,
the chapter plan (binding: this section's entry, plan facts, deviations, "Not verified"),
course/plans/part-04.md, course/decisions.md (plan facts often differed from runs; the
sandbox has NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192, so memory and
heap probes run under `env -u NODE_OPTIONS`), course/progress.md, the previous section
file, its examples, the glossary and course/versions.md. Do not load the whole book.

Rules
- Target the plan's word count (ceiling +10%, headings and version box included). The
  chapter hard cap is 7,000 prose words by `node scripts/word-count.mjs`; plan 6,400.
- Re-run every plan fact you teach. Node 26 via `source /opt/nvm/nvm.sh && nvm use 26`
  (verify `node -v`).
- EVERY number, order or output you quote comes from a saved run under examples/<chapter>/
  (run each probe twice, diff after normalising declared varying values; for
  distributions save the loop script and both outputs and quote the saved counts).
- Print the key example sources (with `// file:` title lines) wherever the walkthrough
  explains code the reader cannot see. Code blocks in the book and files in the repo
  must be byte-identical.
- Bounded waits and `timeout` on anything that could hang or use much memory; ports from
  the plan's range, free-checked with curl, own process group, kill by pid; never pkill;
  never a bare `wait`; servers started inside the script; restore swapped files.
- acme-orders stays unchanged unless the section is a lab.
- Where a run contradicts the docs, report both and pick no side. Flag untested claims
  with `::: version` or "not run". Never invent APIs; if unsure, say so and name the page.
- No "always"/"every"; prose and code lines at most 90 characters; strict TypeScript
  (examples type-check via examples/tsconfig.json: add an include for new file types);
  cross-reference, never redefine (glossary first; term ownership in the Part plan);
  no "the plan"/"Part plan" in reader text; probe-block convention: only the first
  `$ bash ...` line of an output block is what the reader types.
- Teach with the style guide's steps; realistic Acme Orders angle.

End
- `node scripts/check-book.mjs`, `node scripts/check-refs.mjs`,
  `npm run typecheck:examples` (and for labs: in acme-orders `npm run typecheck`,
  `npm test`, `node --test server/test/`).
- Update course/progress.md (section log row; Next: the following section),
  course/glossary.md (terms owned by this section only), course/decisions.md (anything
  decided or any plan-versus-run difference).
- Commit "Section X.Y.Z: title" ending with the two lines:
  Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01Xk5biRZseu56eBbqbrvVR2
- Do NOT push. On a usage-limit error stop and report the reason and reset time.
- Final report: file, word count, runs, findings, deviations.

Lessons from the Chapter 4.1 and 4.2 reviews (avoid these findings)
- Never quote a number from a scratch or unsaved run; if you tried something, save it or
  leave it out. Derived figures (a rate, a ratio) are shown as arithmetic from saved
  numbers, or measured and saved.
- State a cause ("because ...") as fact only when a saved run shows it; otherwise write
  "fits" or "an inference, not run". When a docs sentence and a run differ, quote both.
- Wall-clock times that include thread or process start-up are not the cost of the
  operation: time inside the unit when the claim is about the operation.
- Define or cross-reference every term at first use (isolate, RSS, typed-array names,
  mutant, ABI, and so on).
- Walkthrough text must not explain code the reader cannot see: print it, with a
  `// file:` title; lab excerpts say where they go and include the imports.
- Every `text` command block must be runnable as printed (state env vars like
  SOLUTION=1 or `env -u NODE_OPTIONS` where needed).
- Check prose lines (not only code) are at most 90 characters.
- Plan numbers are leads, not facts: they differed from runs in almost every section.
- Leave headroom: the chapter cap is 7,000 prose words and review fixes add about
  300; do not exceed your section ceiling.
