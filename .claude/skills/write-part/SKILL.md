---
name: write-part
description: Write one whole Part (for example 01) - Part plan with an approval stop, then every chapter through the write-chapter workflow, then a Part review and finish.
argument-hint: <part-number, e.g. 01> [approve chapter plans automatically]
disable-model-invocation: true
---

Write Part $ARGUMENTS of "Senior Full-Stack Developer: The Complete Course".

The Part number is the first word of the arguments; write it with two digits (NN) in
file names. If the arguments contain the words "approve chapter plans automatically",
record that in course/progress.md under the Part's heading as
`Chapter plans: approved automatically (<date>)`, so a resumed session keeps the
setting.

## Stop rules (apply at every step)

Stop and report to the author, without continuing, on any unsolved problem, any failing
check (check-book.mjs, typecheck, tests), or any output or fact that cannot be verified.
The stop rules in .claude/skills/write-chapter/SKILL.md also apply.

## a. Part plan

Skip to step b if `course/plans/part-<NN>.md` exists and its status line says
"approved".

1. Read `course/progress.md`, `course/brief.md`, `course/style-guide.md`, the Part's
   entries in `course/outline.md`, `course/versions.md`, `course/glossary.md`, and the
   default chapter mapping in `course/decisions.md`. Read the plans of earlier Parts
   (course/plans/part-*.md) for terms they own.
2. Versions: list the tools and versions this Part uses. For each row of
   course/versions.md this Part relies on, if its verification date is more than 30
   days before today, re-verify it with web search against the official source, update
   the row (version, status, source, date), and note the change for decisions.md.
3. If `course/plans/part-<NN>.md` does not exist, write it with these headings:
   - `Status: draft (awaiting approval)` (first line after the title).
   - **Chapter order and dependencies**: each chapter, in writing order, with the
     chapters (in this and earlier Parts) it relies on and why.
   - **Term ownership**: a table `Term | Owning chapter | May be mentioned earlier in
     (with forward reference)` covering every major concept in the Part. Each term has
     exactly ONE owning chapter. Terms owned by earlier Parts are listed separately with
     their owner, not re-owned.
   - **Allowed before taught**: concepts later chapters teach that earlier chapters may
     use with a one-line explanation, and those they must avoid. For Part 01 this
     section must list the TypeScript features chapters 1.1-1.9 may use with a one-line
     explanation (for example basic type annotations, interfaces, union types,
     `as const`, `import type`), and the ones they must avoid until 1.10-1.12 (for
     example generics beyond reading a library signature, conditional and mapped types,
     declaration files, advanced narrowing techniques). Decide the final lists from the
     chapters' content and give a reason for each.
   - **Lab arc**: per chapter, what its lab adds to acme-orders/, the files it creates
     or changes, and what must already exist from earlier labs. The arc must leave
     `npm test` and `npm run typecheck` passing after every chapter.
   - **Word budget**: per chapter (each 5,500-7,000 prose words) and the Part total.
   - **Versions**: the versions this Part uses, matching course/versions.md, and any
     re-verification done in step 2.
4. Append a dated entry to `course/decisions.md` with the plan's key decisions (chapter
   order changes, contested term ownership, allowed-before-taught lists, lab arc
   milestones, version updates).
5. Commit: `Part NN plan`.
6. Show the author a summary (chapter order, notable ownership and dependency choices,
   lab arc in one line per chapter, budget total, version changes) and STOP.
   Continue only when the author replies "approved": then set
   `Status: approved (<date>)` in the plan, commit `Part NN plan approved`, and go on.

## b. Chapters

1. Take the Part's chapters in the order of the approved Part plan. Start from the first
   chapter whose status in course/progress.md is not "complete".
2. For each chapter, follow `.claude/skills/write-chapter/SKILL.md` for that chapter,
   with one change: its chapter-plan step must follow the Part plan (the terms the
   chapter owns and may mention, the allowed-before-taught rules, the lab arc entry, and
   the word budget). A chapter plan that has to deviate from the Part plan is a problem:
   stop and show the deviation instead of approving it automatically.
3. Approval of chapter plans: if the Part's progress entry says
   `Chapter plans: approved automatically`, approve them automatically; otherwise stop
   at each chapter plan as write-chapter does.
4. Continue to the next chapter only when the current one is "complete".

## c. Part review

After the last chapter is complete:

1. Terms: for every row of the term ownership table, check that the term is defined in
   its owning chapter and nowhere else (search book/ for definitions and course/
   glossary.md for the "Defined in section" column), and that earlier mentions carry a
   forward reference.
2. Cross-references: run `node scripts/check-refs.mjs` and check that every
   "Section X.Y.Z", "Chapter X.Y" and "Figure X.Y.Z" reference resolves.
3. Lab arc: compare acme-orders/ with the plan's lab arc; run `npm test` and
   `npm run typecheck` in acme-orders/; both must pass.
4. Version boxes: every chapter's "::: version" box uses the same versions for the
   same tools, matching course/versions.md.
5. Words: `node scripts/word-count.mjs` totals for the Part are within the plan.
6. Write the findings to `reviews/part-<NN>.md`. Apply only meaning-preserving fixes
   (formatting, broken reference numbers, version box inconsistencies that contradict
   course/versions.md, typos). List every other finding under "Needs author decision".

## d. Finish

1. Run `node scripts/check-book.mjs book/<NN>-<part-slug>` and fix or stop.
2. If `pandoc` is installed, run
   `BOOK_DIR=book/<NN>-<part-slug> OUT_FILE=build/part-<NN>.pdf bash scripts/build-pdf.sh`.
   If it fails only because the LaTeX engine is missing, say so in the report; do not
   install anything.
3. Commit: `Part NN complete`, then `git push origin HEAD` and send one notification,
   as in write-chapter's push-and-notify step:
   `Part NN complete: <chapters> chapters, <words> words, pushed <short sha>. Read:
   https://nabil-sannaghi.github.io/FullStack-course-by-folder/#part-NN`
   (Each chapter already pushed and notified when write-chapter finished it.)
4. Report: chapters written, words per chapter and total versus budget, the review's
   open items, the PDF result, and the next Part.
