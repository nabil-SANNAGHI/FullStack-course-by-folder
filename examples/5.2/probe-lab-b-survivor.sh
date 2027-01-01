#!/usr/bin/env bash
# file: examples/5.2/probe-lab-b-survivor.sh
# The one survivor of Lab A (Section 5.2.11) that Lab B (Section 5.2.12) must kill: the
# cursor's id replaced with "x" (`id: last.order.ref` in the router then, in
# orders/service.mts now: "a forged id is accepted until Lab B"). The mutant is made in a
# scratch copy of acme-orders and run against the Express contract suite, then the
# service test; the real tree is never edited. TMPDIR points into the scratch folder.
# Usage (repository root): bash examples/5.2/probe-lab-b-survivor.sh
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
cp -a "$root/acme-orders/package.json" "$root/acme-orders/tsconfig.json" \
  "$root/acme-orders/src" "$root/acme-orders/server" "$root/acme-orders/api-express" \
  "$root/acme-orders/api-contract" "$sc/"
ln -s "$root/acme-orders/node_modules" "$sc/node_modules"
export TMPDIR=$S/tmp
run() { # label, test file: the failures and counts only
  (cd "$sc" && timeout -k 3 60 node --test "$2" 2>&1) \
    | grep -E '^(✖ [A-Z]|✖ [a-z]|ℹ (pass|fail|cancelled) )' | grep -v '^✖ failing' \
    | sed -E 's/ \([0-9.]+ms\)//' | sort -u | sed "s/^/$1: /"
}
real=$root/acme-orders/api-express/src/orders/service.mts
before=$(sha256sum < "$real")
echo '$ bash examples/5.2/probe-lab-b-survivor.sh'
echo "service.mts line $(grep -n 'encodeCursor({' "$real" | cut -d: -f1): \
$(grep -o 'id: [^ ]* })' "$real")"
run "unchanged" api-express/test/contract.test.mts
sed -i 's/id: last.order.ref })/id: "x" })/' "$sc/api-express/src/orders/service.mts"
echo "the mutant:       $(grep -o 'id: [^ ]* })' "$sc/api-express/src/orders/service.mts")"
run "mutant, suite" api-express/test/contract.test.mts
run "mutant, service test" api-express/test/service.test.mts
echo "real service.mts unchanged: $([ "$before" = "$(sha256sum < "$real")" ] && echo yes || echo NO)"
echo "processes left: $(pgrep -fc '^[^ ]*node( .*)? .*api-express/test/(contract|service).test.mts')"
