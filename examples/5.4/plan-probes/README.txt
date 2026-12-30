Plan probes of Chapter 5.4 (scratch runs; NOT book examples and NOT lab code).

Run, from the repository root:   bash examples/5.4/plan-probes/run-probes.sh [OUTDIR]

What it does: installs the pinned packages in a temporary folder (mktemp -d, removed on
exit; nothing is added to any package.json): @nestjs/* 12.8.0, @nestjs/mapped-types 12.0.2,
reflect-metadata 0.2.2, rxjs 7.8.2, typescript 6.0.3, @types/node 26.6.6, @types/express
5.0.6, zod 4.6.7, class-validator 0.15.1, class-transformer 0.5.1; compiles the *.mts.txt
sources with the repository's strict options plus the two decorator flags; runs each probe
under Node 26 and writes NN-name-output.txt next to the sources. Every server listens on
port 0. The last line is a pgrep that must print nothing. Run twice: the outputs are equal.

Files: pNN-*.mts.txt (probes; .txt so typecheck:examples ignores them), h.mts.txt (helper),
tsconfig*.json.txt, run-probes.sh, 00-versions-output.txt, 00-tsc-output.txt, NN-*-output.txt.
lab-prototype/ holds the throwaway api-nest files and the changed shared suite behind the
numbers in course/plans/chapter-5.4.md "Lab" (copy them over a copy of acme-orders; they are
not lab code and are not run by this script).

Probe number to file: P1 01-basics (p01, p01b), P2 02-params, P3 03-res, P4 04-stream (p04,
p04b), P5 05-standard-schema (p05, p05b), P6 06-class-validator (p06, p06b), P7 07-parse-pipes,
P8 08-serialize, P9 09-versioning-mapped, P10 12-router-settings and 13-body-limit.
