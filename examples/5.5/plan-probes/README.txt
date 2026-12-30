Plan probes of Chapter 5.5 (scratch runs; NOT book examples and NOT lab code).

Run, from the repository root:   bash examples/5.5/plan-probes/run-probes.sh [OUTDIR]
and, for the lab numbers:        bash examples/5.5/plan-probes/lab-prototype/apply-and-run.sh

run-probes.sh installs the pinned packages in a temporary folder (mktemp -d, removed on
exit; nothing is added to any package.json): @nestjs/* 12.8.0, reflect-metadata 0.2.2, rxjs
7.8.2, typescript 6.0.3, @types/node 26.6.6, @types/express 5.0.6, zod 4.6.7; compiles the
*.mts.txt sources with the repository's strict options plus the two decorator flags; runs each
probe under Node 26 and writes NN-name-output.txt. Every server listens on port 0. The last
line is a pgrep that must print nothing. Run twice: the outputs are equal (checked 2026-12-30).

Files: pNN-*.mts.txt (probes; .txt so typecheck:examples ignores them), h.mts.txt (helper),
tsconfig*.json.txt, run-probes.sh, 00-versions-output.txt, 00-tsc-output.txt, NN-*-output.txt,
14-lab-prototype-output.txt. lab-prototype/ holds the throwaway api-nest files (paths kept,
".txt" added) and the changed shared suite behind the numbers in course/plans/chapter-5.5.md
"Lab"; apply-and-run.sh overlays them on a COPY of acme-orders in a temporary folder (the live
tree is not touched), builds and prints the summaries. They are not lab code.

Probe number to file: P1 01-order, P2 02-middleware, P3 03-context-errors, P4 04-guards,
P5 05-interceptors, P6 06-pipes, P7 07-filters, P8 08-binding-testing, P9 09-execution-context,
P10 10-route-options, P11 11-multiple, P12 12-rxjs-minimum, P13 13-unhandled-log,
P14 14-lab-prototype.
