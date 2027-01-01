# Section writer brief, Part 05 (overrides course/plans/section-brief.md)

Read course/plans/section-brief.md first; it is the Part 04 brief. Apply it with these
changes (they win on any conflict).

- Branch `claude/part-05`; paths `examples/<chapter>/` and `book/05-express-nestjs/`.
  Binding plans: course/plans/part-05.md and the chapter plan; decisions D1 onward in
  course/decisions.md (D18-D28 for Chapter 5.1).
- Prose: chapter cap 7,000 words; the chapter plan sets the total (5.1: 5,920). A
  section ceiling is +8%, and a section never passes its target: aim for 90-100%.
  The key has a hard stop in the chapter plan; report before passing it.
- Express is installed per D25: temp folder (`mktemp -d`) for probes, root
  package.json from 5.1.2, acme-orders at Lab A. Express 4.22.3 only in a temp folder.
- expressjs.com and docs.nestjs.com return 403: quote no guide page; write a guide
  claim as "recalled, verify at <page>". Use runs, shipped source/typings and READMEs.
- Examples use port 0 and `timeout`; end each probe with
  `pgrep -f '^[^ ]*node .*examples/<chapter>/'` printing nothing. Print no port, pid,
  Date or absolute path.
- Handlers use `import type { Request, Response, NextFunction } from "express"`, no
  `any`; read `req.body` as `unknown`. Use Express 5 path syntax. Never depend on
  `Layer` internals. The order of `finish` and `close` is not a contract. Give a cause
  only if a run or the shipped source shows it ("the source shows ..."). Name no CVE
  number you did not read in History.md.
- Build machinery lives in examples/<chapter>/ (build-section.mjs, build-key.mjs,
  check-blocks.mjs, samples.mjs). Edit only templates. `mutate.mjs` and
  `mutants-report.mjs` are copied and adapted from examples/4.11/ by the Lab A writer.
- Gates at the end: check-book, check-refs, `npm run typecheck:examples`, builders
  `--check`, check-blocks; site `npm test` after any convention change; for labs also
  acme-orders `npm run typecheck`, `npm test` and `node --test server/test/`
  (baseline 569 and 263).
- Drop the Part 04 `env -u NODE_OPTIONS` warning unless the section measures memory.
