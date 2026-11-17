---
name: review-section
description: Review one written book section (for example 1.1.3) against course/brief.md and course/style-guide.md and list concrete fixes, without rewriting anything.
argument-hint: <section-number, e.g. 1.1.3>
disable-model-invocation: true
---

Review section $ARGUMENTS. Do not edit any file. The output is a list of fixes.

## Load

1. Read `course/brief.md`, `course/style-guide.md`, and the chapter's entry in
   `course/outline.md` to learn which anatomy item this section is.
2. Read the section file for $ARGUMENTS under `book/`.
3. Read `course/glossary.md` and `course/versions.md`.

## Check

1. **Anatomy item**: the section delivers what its anatomy item requires (for example
   8-12 interview questions with model answers and follow-ups; quiz with no answers
   shown; Answer Key with full solutions).
2. **Teaching steps** (core sections): for each concept, mark which of the 9 steps are
   present, thin, or missing.
3. **Lists and tables**: count lines of bullets and tables versus all non-code lines.
   Report the percentage; over 25% is a fix. Tables used for anything other than
   comparisons is a fix.
4. **Undefined terms**: every technical term is defined in this section, defined in an
   earlier section per the glossary, or cross-referenced. List each offender with its
   line.
5. **Real outputs**: every example that produces output has a matching file under
   `examples/` or `acme-orders/`. Run each one and diff its output against the book.
   Report mismatches.
6. **Code**: language tag and title comment on every block; runnable, no placeholders
   or "..."; strict TypeScript; erasableSyntaxOnly; `import type` for types.
   Run `npm run typecheck:examples`.
7. **Version notes**: version-sensitive facts carry a `::: version` callout and match
   `course/versions.md`.
8. **Line length and format**: run `node scripts/check-book.mjs` and include its
   findings for this file.
9. **Tone and accuracy**: hype, filler, emojis, opinions stated as facts, claims about
   APIs that should be checked against official docs.

## Report

A numbered list of concrete fixes, most important first. Each item gives the line
number, the problem, and the specific change to make. End with a one-line verdict:
"ready", "ready after fixes", or "needs rework".
