---
name: write-chapter
description: Write one whole chapter (for example 1.1) - chapter plan with an approval stop, then every section through the write-section workflow (one fresh subagent per section), then a chapter review.
argument-hint: <chapter-number, e.g. 1.1> [approve chapter plans automatically]
disable-model-invocation: true
---

Write chapter $ARGUMENTS of "Senior Full-Stack Developer: The Complete Course".

The chapter number is the first word of the arguments. If the arguments contain the
words "approve chapter plans automatically", the plan step does not stop for approval.

## Stop rules (apply at every step)

Stop and report to the author, without continuing, when:
- a check fails (check-book.mjs, typecheck, tests) and the fix is not obvious and
  meaning-preserving;
- an example's output cannot be produced by actually running it;
- a fact or API cannot be verified against an official source;
- a section subagent reports a problem it did not solve.

Never mark a chapter complete while any of these is open.

## 1. Load context

1. Read `course/progress.md`. Find the chapter's status and its sections in the
   section log.
2. Read `course/style-guide.md`, the chapter's entry in `course/outline.md`, and
   `course/versions.md`.
3. If `course/plans/part-<NN>.md` exists for this chapter's Part, read it. Its term
   ownership, allowed-before-taught rules, lab arc and word budget are binding for this
   chapter.
4. Read the glossary rows this chapter will rely on. Do not load other chapters' files.

## 2. Chapter plan

Skip to step 3 if `course/plans/chapter-<X.Y>.md` exists and its status line says
"approved".

1. If the plan file does not exist, write `course/plans/chapter-<X.Y>.md`:
   - First line after the title: `Status: draft (awaiting approval)`.
   - Section list covering the full chapter anatomy (course/brief.md items 1-10), using
     the default mapping in course/decisions.md unless the chapter needs a different
     one. For each section: number, title, file name, anatomy item, concepts taught,
     terms it defines, examples it will create (examples/X.Y/...), word budget.
   - Terms: the terms this chapter owns (must match the Part plan if there is one) and
     the earlier sections it cross-references.
   - Lab: the files the lab creates or changes in acme-orders/ and what must already
     exist (must match the Part plan's lab arc if there is one).
   - Word budget: per section and total (5,500-7,000 prose words; within the Part
     plan's budget for this chapter if there is one).
   - Versions: the rows of course/versions.md the chapter's "::: version" box will use.
2. Add the section list to the chapter's entry in `course/outline.md`, one line per
   section:
   `  - 1.1.3 Values, primitives and references (core) -> 1.1.03-values-primitives-references.md`
3. Append a dated entry to `course/decisions.md` recording the section list and any
   deviation from the default mapping. Set the chapter's status in progress.md to
   "planned".
4. Commit: `Chapter X.Y plan`.
5. Approval:
   - With "approve chapter plans automatically": set the status line to
     `Status: approved (automatic, <date>)`, commit, and continue.
   - Otherwise: show a short summary (sections, terms owned, lab changes, budget) and
     STOP. When the author replies "approved", set
     `Status: approved (<date>)`, commit, and continue with step 3.

## 3. Sections

For each section in the approved plan, in order, skipping sections already listed in
the section log of course/progress.md:

1. Launch ONE fresh general-purpose subagent with this brief (fill in the number):
   "You are writing section X.Y.Z of the course-book in this repository. Read
   .claude/skills/write-section/SKILL.md and follow it exactly for section X.Y.Z,
   including the commit. The chapter plan course/plans/chapter-X.Y.md (approved) and,
   if it exists, course/plans/part-NN.md are binding. Do not write any other section.
   If anything fails or cannot be verified, stop and report it instead of guessing.
   Report: file written, prose word count, examples run, terms added, problems."
2. When it returns, verify in this session:
   - `git log -1 --format=%s` is `Section X.Y.Z: ...`;
   - `node scripts/check-book.mjs` exits 0;
   - course/progress.md "Next:" now points past X.Y.Z.
3. If the subagent reported a problem or a verification fails, STOP (see Stop rules).
4. Wait for each subagent before starting the next; sections build on each other.

## 4. Chapter review

1. Launch one fresh general-purpose subagent: "Read
   .claude/skills/review-section/SKILL.md and apply its checks to every section of
   chapter X.Y (files listed in course/plans/chapter-X.Y.md). Also check chapter-level
   rules: the full anatomy is present and in order; 8-12 interview questions; 8-10 quiz
   questions with answers only in the Answer Key; every exercise has a full solution in
   the Answer Key; prose word count (node scripts/word-count.mjs --sections) is
   5,500-7,000 and matches the plan; the lab matches the plan and npm test and
   npm run typecheck pass in acme-orders/. Write the findings to
   reviews/chapter-X.Y.md. Do not edit book files."
2. Apply only meaning-preserving fixes (formatting, typos, line length, missing
   language tags or captions, broken cross-reference numbers). List every other finding
   for the author in reviews/chapter-X.Y.md under "Needs author decision".
3. Run `node scripts/check-book.mjs`, `npm run typecheck:examples`, and in acme-orders/
   `npm test` and `npm run typecheck`. All must pass.
4. If nothing is left under "Needs author decision", set the chapter's status in
   course/progress.md to "complete"; otherwise set it to "drafted" and STOP after the
   commit.
5. Commit: `Chapter X.Y complete` (or `Chapter X.Y review` when it stays "drafted").
6. Push and notify (the author asked for this on 2026-12-01, see course/decisions.md):
   - `git push origin HEAD`. Never force-push. If the push is rejected (for example a
     cloud session that may only push `claude/` branches), say so in the report and
     continue; the commit is safe locally.
   - Send one notification with the PushNotification tool (it reaches the author's
     Claude mobile app), one line under 200 characters:
     `Chapter X.Y done: <title>. <N> words, pushed <short sha>. Read: <url>`
     where <url> is
     `https://nabil-sannaghi.github.io/FullStack-course-by-folder/book/X-Y/` (the site
     redeploys on every push to main that changes book/; give the URL only when the
     push went to main). If the push failed, say that instead of "pushed". If the tool
     is unavailable, put the same line at the top of the report: cloud sessions show
     it in the mobile app.
7. Report: sections written, total prose words versus budget, review findings, open
   items, and the next chapter.
