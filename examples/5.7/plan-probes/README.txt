Plan probes of Chapter 5.7 (scratch runs; NOT book examples and NOT lab code).

Run, from the repository root:   bash examples/5.7/plan-probes/run-probes.sh [OUTDIR]
the lab numbers alone:           bash examples/5.7/plan-probes/lab-prototype/apply-and-run.sh
the lab mutant forecast:         bash examples/5.7/plan-probes/lab-prototype/mutants.sh   (about ten minutes)

run-probes.sh installs NOTHING: it symlinks the repository's node_modules into a temporary
folder (mktemp -d, removed on exit), compiles the p0N-*.mts.txt sources with the repository's
strict options plus the two decorator flags, runs each probe under Node 26 and writes
NN-name-output.txt. node:sqlite is built in. The registry probe (p06) only READS (npm view) and
unpacks tarballs in a temporary folder; nothing is installed or run. The last line is a pgrep
that prints nothing. Run twice on 2026-12-30: every output is byte-identical.

Probe number to file: P1 01-sqlite-basics, P2 02-sqlite-transactions, P3 03-sqlite-errors,
P4 04-sqlite-mapping, P5 05-types-database (compiled, expected to FAIL: tsc exit 2), P6
06-orm-registry, P7 07-reading (page statuses; docs.nestjs.com, typeorm.io, mongoosejs.com,
prisma.io, drizzle and sqlite.org answer 000 through the proxy), P8 08-lab-old-tests (the live
5.6 tests against the new sources), P9 09-lab-prototype (a COPY of acme-orders in a mktemp
folder; the live tree is untouched), P10 10-lab-variant (POST /orders made @Transactional),
P11 11-lab-leaky-cache (a cache keyed by ref against the contract suite), P12 13-lab-mutants
(47 hand-written mutants).
13-lab-mutants-run1-output.txt is the first run (44 mutants, 41 killed, 3 survived: an update's
position not asserted, the exact-fill page, ORDER BY removed with alphabetical inserts);
13-lab-mutants-output.txt is the run after five tests were added or sharpened (47 of 47 killed).
lab-prototype/ holds the throwaway api-nest files (path kept, ".txt" added). They are NOT lab
code: the section writers write the lab afresh.
