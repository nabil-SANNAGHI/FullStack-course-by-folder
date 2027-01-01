Plan probes of Chapter 5.6 (scratch runs; NOT book examples and NOT lab code).

Run, from the repository root:   bash examples/5.6/plan-probes/run-probes.sh [OUTDIR]
the lab numbers alone:           bash examples/5.6/plan-probes/lab-prototype/apply-and-run.sh
the lab mutant forecast:         bash examples/5.6/plan-probes/lab-prototype/mutants.sh

run-probes.sh installs the pinned packages in a temporary folder (mktemp -d, removed on
exit; nothing is added to any package.json): @nestjs/* 12.8.0, @nestjs/config 12.1.2,
nestjs-cls 7.1.0, reflect-metadata 0.2.2, rxjs 7.8.2, typescript 6.0.3, @types/node 26.6.6,
@types/express 5.0.6, zod 4.6.7; compiles the *.mts.txt sources with the repository's strict
options plus the two decorator flags; runs each probe under Node 26 and writes
NN-name-output.txt. Every server listens on port 0. The last line is a pgrep that prints
nothing. Run twice on 2026-12-30: every output is byte-identical except 07-scope-cost-output.txt
(timings of one run on this 4-CPU machine; the book states an order and a ratio, never a
duration, and reruns that probe).

Probe number to file: P1 01-config-basics, P2 02-config-validate, P3 03-config-registeras,
P4 04-config-expand, P5 05-scope-bubbling, P6 06-als-vs-request, P7 07-scope-cost,
P8 08-tenant-resolution, P9 09-tenant-store, P10 10-per-tenant-config, P11 11-nestjs-cls,
P12 12-lab-prototype (a COPY of acme-orders in a mktemp folder: a node_modules of symlinks to
the live one plus a real @nestjs/config; the live tree is untouched), P13 13-lab-mutants.
13-lab-mutants-run1-output.txt is the first run (22 mutants, 18 killed, 4 survived: the write-once
check, the per-tenant lookup and the per-tenant timeout of a test that passed through an
implicit 10 s default, and skipProcessEnv); 13-lab-mutants-output.txt is the run after the
tests were hardened (22 of 22 killed). lab-prototype/ holds the throwaway api-nest files (path
kept, ".txt" added). They are NOT lab code: the section writers write the lab afresh.
