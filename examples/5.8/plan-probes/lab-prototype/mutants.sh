#!/usr/bin/env bash
# The mutation FORECAST of the Chapter 5.8 lab (P11): hand-written mutants of the prototype
# (mutants.py), one at a time, serial, each under timeout, in a throwaway copy; the live
# tree is not touched. Takes about fifteen minutes. Usage, from the repository root:
#   NM=<scratch folder> bash examples/5.8/plan-probes/lab-prototype/mutants.sh
set -u
source "$(dirname "$0")/copy-lib.sh"
make_copy
build
python3 "$HERE/mutants.py" "$T"
git -C "$ROOT" status --short acme-orders | head -3
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
