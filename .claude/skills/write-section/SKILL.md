---
name: write-section
description: Write exactly one book section (for example 1.1.3) into its file, following the session protocol in CLAUDE.md, then verify, update the course files and commit.
argument-hint: <section-number, e.g. 1.1.3>
disable-model-invocation: true
---

Write section $ARGUMENTS of "Senior Full-Stack Developer: The Complete Course".
Write exactly one section. Do not start the next one.

## 1. Load context (only what is needed)

1. Read `course/progress.md`. If $ARGUMENTS is not the "Next:" section, stop and ask
   whether to continue anyway.
2. Read `course/style-guide.md` and the chapter's entry in `course/outline.md`.
3. Read the previous section's file (if any) and the rows of `course/glossary.md`
   relevant to this section. Read `course/versions.md` rows for the tools used.
4. Do not read other book files unless this section cross-references them; then read
   only the referenced section.

## 2. Plans

If `course/plans/chapter-<X.Y>.md` exists, read it: its section list, terms, examples,
lab steps and word budget for this section are binding. If it is not "approved", stop
and say so. If `course/plans/part-<NN>.md` exists, follow its term ownership and
allowed-before-taught rules. Skip the rest of this step when a chapter plan exists.

First section of a chapter only (X.Y.1), when there is no chapter plan: before writing,
if the chapter in `course/outline.md` has no detailed section list:

1. Design the chapter's section list so it covers the full chapter anatomy from
   `course/brief.md` (items 1-10), using the default mapping in `course/decisions.md`
   unless the chapter needs a different one. Aim for 5,500-7,000 prose words in total.
2. Add the list under the chapter's line in `course/outline.md`, one line per section:
   `  - 1.1.3 Values, primitives and references (core) -> 1.1.03-values-primitives-references.md`
3. Append a dated entry to `course/decisions.md` recording the section list and any
   deviation from the default mapping.
4. The first section file starts with `# Chapter X.Y — Title`, then a `::: version`
   box listing the pinned versions this chapter uses.

## 3. Plan

1. Identify the section's anatomy item (from the outline) and, for a core section, the
   concepts it teaches.
2. List every term you will use that is not yet in `course/glossary.md`. For each one,
   decide: define it here, or cross-reference the section that defines it. Show this
   list before writing.

## 4. Write

1. Write the section into
   `book/<NN-part-slug>/<X.Y.ZZ>-<slug>.md` (file name from the outline). The file
   holds exactly one `## X.Y.Z Title` heading.
2. Core sections follow all 9 teaching steps in `course/style-guide.md` section 2.
   Prose first; at most 25% bullets or tables.
3. Save every example under `examples/X.Y/` or in `acme-orders/`, run it with Node.js
   26, and paste the real output in a `text` block that starts with `$ <command>`.
   Never type output by hand.
4. Type-check: `npm run typecheck:examples` (repository root) and, if acme-orders
   changed, `npm run typecheck` and `npm test` in `acme-orders/`. All must pass.
5. Mark every version-sensitive fact with a `::: version` callout.

## 5. Finish

1. Run `node scripts/check-book.mjs`; fix every problem until it exits 0.
2. Run `node scripts/word-count.mjs` and note the chapter's running total.
3. Update `course/progress.md`: add a row to the section log, set the chapter status
   (in progress, or drafted after the last section), and set "Next:" to the following
   section number (the next chapter's X.Y.1 after the last section).
4. Add a row to `course/glossary.md` for every term this section defines.
5. Append to `course/decisions.md` anything decided during the session.
6. Commit all changed files with the message `Section X.Y.Z: <section title>`.
7. Report: file written, word count, examples run, terms added, and the next section.
