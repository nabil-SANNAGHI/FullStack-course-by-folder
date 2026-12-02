# Style Guide

Derived from course/brief.md and course/decisions.md. If this file and decisions.md
disagree, decisions.md wins and this file is corrected.

## 1. Voice and tone

- Clear, calm, professional, direct. Write to one reader, "you".
- No hype ("blazingly fast", "magic"), no filler ("it is worth noting that",
  "simply", "just"), no emojis.
- Separate facts from opinions. State an opinion as one ("I recommend X because ...")
  and always give the reason.
- Never copy text from other books or documentation. Explain in your own words and
  link the primary source in Further reading.

## 2. Teaching each concept

Every concept in a core section goes through these steps, in this order:

1. Motivation: the real problem, and what breaks without the concept.
2. Intuition: a mental model or analogy, before any formal definition.
3. Precise definition, and how it works internally.
4. Smallest example, then a realistic production example (usually Acme Orders).
5. Step-by-step walkthrough of the code, with the real output.
6. "What if we change X?" variations, each with its real output.
7. Common mistakes, with a debugging walkthrough: broken code, symptoms, diagnosis,
   fix.
8. Trade-offs: when to use it, when not to, and the alternatives.
9. Performance, security and testing implications, where relevant.

A step may be short when the concept is small, but it may not be skipped silently. If a
step does not apply, say so in one sentence.

## 3. Progression and terminology

- Never use a term before it is defined. If a later chapter teaches it, either define it
  briefly here or cross-reference: "(see Section 6.6.2)".
- Check course/glossary.md before writing. Every term a section defines gets a glossary
  row in the same session.
- Assume basic programming knowledge only. Do not assume knowledge of any topic a prior
  chapter has not taught.

## 4. Prose, lists and tables

- Prose first. At most 25% of any teaching section may be bullets or tables (measured
  in lines of the section, excluding code blocks).
  Exempt: further-reading link lists in summary sections (decision 2026-12-02).
- Tables only for comparisons.
- Paragraphs carry the explanation; a list may summarize what the paragraphs taught,
  never replace them.
- No wrapped prose line may start with `1. ` or `1) ` while it continues a paragraph:
  CommonMark lets an ordered list starting at 1 interrupt a paragraph, so the line
  silently becomes a list. Re-wrap so another word starts the line. check-book.mjs
  flags such a line (decision 2026-12-02, Chapter 1.5 review).

## 5. Chapter anatomy

Every chapter has these parts, in this order:

1. Why this matters (a real-world scenario or incident)
2. Learning objectives and prerequisites
3. Core sections (each following section 2 of this guide)
4. Guided lab extending Acme Orders step by step
5. Common mistakes and debugging clinic
6. Exercises in 3 tiers: guided, independent, challenge
7. Interview section: 8-12 questions, model answers, follow-ups
8. Self-check quiz: 8-10 questions, answers NOT shown here
9. Summary, one-page cheat sheet, further reading (official docs and primary sources
   only)
10. Answer Key: quiz answers with explanations, full exercise solutions, interview
    notes

Length: 5,500-7,000 words of prose per chapter, plus code. Check with
`node scripts/word-count.mjs`.

## 6. Files and headings

- One file per section:
  `book/<NN-part-slug>/<chapter>.<section, 2 digits>-<slug>.md`, for example
  `book/01-javascript-typescript/1.1.03-values-primitives-references.md`.
- Headings:
  - `# Chapter 1.1 — Title` (only in the chapter's first section file)
  - `## 1.1.3 Section title` (exactly one per file)
  - `### Subsection` (no numbers)
- Cross-references: "see Section 6.6.2", "see Figure 1.1.3", "see Chapter 4.4".

## 7. Callouts

Pandoc fenced divs. Each marker on its own line, with one space after `:::`:

```markdown
::: warning
Mutating a shared array inside a closure changes it for every caller.
:::
```

Allowed types: `tip`, `warning`, `version`, `interview`, `exercise`. Close with a line
containing only `:::`. Do not nest callouts.

- `::: version` opens every chapter (right after the chapter heading) and lists the
  pinned versions the chapter uses, copied from course/versions.md. Use it also for any
  version-sensitive fact in the text ("Version note").
- `::: interview` marks a point interviewers commonly probe.
- `::: exercise` marks an exercise inside a section; the solution goes to the Answer Key.

## 8. Code

- Correct, complete and runnable. No placeholders, no `...`, no elided bodies. No
  pseudo-code unless the block is labeled as pseudo-code in its title comment.
- Every fenced block has a language tag: `ts`, `tsx`, `js`, `json`, `sql`, `bash`,
  `yaml`, `html`, `css`, `text`, `diagram`, `mermaid`, `markdown`.
- First line of every source block is a title comment naming its file:
  `// file: examples/1.1/closures.mts`, `-- file: acme-orders/db/001-init.sql`,
  `# file: acme-orders/compose.yaml`. A fragment of a larger file uses
  `// excerpt: acme-orders/src/orders.mts (the total() function)`.
- Every line inside a code block is at most 90 characters (check-book.mjs enforces it).
- TypeScript is strict. Runnable files use `.mts`, run with `node file.mts` (type
  stripping), and import local files with explicit `.mts` extensions.
- erasableSyntaxOnly: no `enum`, no namespaces with values, no parameter properties.
  Classes declare their fields explicitly. Use `as const` objects or union types where
  an enum would be tempting.
- Use `import type` for type-only imports (verbatimModuleSyntax).
- Write emoji and special characters in code as escape sequences: `"\u{1F44D}"`.
- Money: integer minor units (cents) with a named rounding policy
  (for example `roundHalfEven`). Never floating-point currency.
- Dates: instants stored in UTC; calendar values as plain dates and times; use
  `Temporal` for date logic.
- Tests: `node:test` and `node:assert/strict` until Part 10 introduces Vitest.
- Never invent an API. If unsure whether an API exists or how it behaves, say so in the
  text and name the official page to verify.

## 9. Output

- Every example that produces output is saved under `examples/<chapter>/` or in
  `acme-orders/`, actually run, and its real output pasted below it. Never guess output.
- Output goes in a `text` block whose first line is the command, prefixed with `$ `:

```text
$ node examples/1.1/closures.mts
counter: 1
counter: 2
```

- Run every example from the repository root, so the command matches the title line.
  React examples (Part 02) are .tsx and run with `node --import tsx examples/2.1/x.tsx`;
  tsx reads the JSX setting from the root tsconfig.json, so they fail from other folders.
  In acme-orders/, run its own scripts from acme-orders/.
- Compiler and type errors shown in the book are output too. The file that produces
  them is saved under examples/X.Y/broken/ (excluded from npm run typecheck:examples)
  and the error is captured with `npx tsc --noEmit -p examples/tsconfig.react.json`
  style commands or `npx tsc --noEmit --jsx react-jsx <file>`; the title line shows the
  command used. Never quote an error from a deleted scratch file.
- If output varies between runs (timestamps, ids, timings), say so and explain which
  parts vary.

## 10. Diagrams and figures

- ASCII diagrams (fence tag `diagram`) or Mermaid (fence tag `mermaid`). ASCII uses
  only `+ - | / \ < > ^ v * =` and letters; no box-drawing characters.
- At most 90 characters wide.
- The caption is the line right after the closing fence (one blank line allowed):
  `Figure 1.1.3: The scope chain while counter() runs`. Figures are numbered per
  chapter, in order. Images use the caption as their alt text.

## 11. Accuracy

- Flag every version-sensitive fact with a `::: version` callout (a Version note).
- Further reading: official documentation, specifications, RFCs and primary sources
  only.
- When behavior differs between runtimes or versions, name the version you tested on.
