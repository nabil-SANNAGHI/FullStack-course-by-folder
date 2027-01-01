Plan probes for Chapter 5.2 (written 2026-12-29 while planning; scratch runs, NOT book examples).
Each *.mjs was run with Node.js 26.14.0 from the repository root (express 5.3.0, zod 4.6.7 in the
root node_modules) except 08 and 12, which import lab files by a relative path and were run from
acme-orders/ (node ../examples/5.2/plan-probes/NN-name.mjs). 10-types.mts.txt is a .txt so
typecheck:examples ignores it; it was copied to a temporary .mts, checked with tsc under the
repository options (exit 0) and the copy deleted. 13-baseline-output.txt is a one-line note of the
baseline test counts. Stderr (the final handler logs errors there) was discarded in 01, 02, 03, 06,
07, 09 and 14. The section writers re-run every fact they teach and save their own examples under
examples/5.2/; nothing here is pasted into the book. Paths in saved outputs are replaced by <repo>.
