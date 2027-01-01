#!/usr/bin/env bash
# file: examples/5.2/probe-lab-a-survivor.sh
# The one survivor of Section 5.1.11 that Lab A (Section 5.2.11) must kill: in the
# export route of router.mts, `await pipeline(exportLines(), res)` without its `await`
# ("no test makes the export stream fail"). The mutant is made in a scratch copy of
# acme-orders and run against the Express contract suite, which now has a failing-export
# scenario; the real tree is never edited. TMPDIR points into the scratch folder.
# It reads the LIVE tree of the Lab A commit: since Lab B (Section 5.2.12) the export
# handler is in orders/controller.mts, the sed finds nothing and the script no longer
# reproduces its saved output (probe-lab-b-survivor.sh is its Lab B twin). At HEAD it
# prints an empty "the line in router.mts:" and "mutant: pass 24 / fail 0", not the saved
# "fail 1"; it reproduces only from `git archive 586876d` (the Lab A commit).
# Usage (repository root): bash examples/5.2/probe-lab-a-survivor.sh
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
run() { # label: the contract suite, failures and counts only
  (cd "$sc" && timeout -k 3 60 node --test api-express/test/contract.test.mts 2>&1) \
    | grep -E '^(✖ [A-Z]|ℹ (pass|fail|cancelled) )' | sed -E 's/ \([0-9.]+ms\)//' \
    | sort -u | sed "s/^/$1: /"
}
real=$root/acme-orders/api-express/src/orders/router.mts
before=$(sha256sum < "$real")
echo '$ bash examples/5.2/probe-lab-a-survivor.sh'
echo "the line in router.mts: $(grep -n 'pipeline(exportLines' "$real" | sed 's/  */ /g')"
run "unchanged"
sed -i 's/      await pipeline(exportLines(), res);/      pipeline(exportLines(), res);/' \
  "$sc/api-express/src/orders/router.mts"
echo "the mutant:    $(grep -n 'pipeline(exportLines' "$sc/api-express/src/orders/router.mts" | sed 's/  */ /g')"
run "mutant"
echo "real router.mts unchanged: $([ "$before" = "$(sha256sum < "$real")" ] && echo yes || echo NO)"
echo "processes left: $(pgrep -fc '^[^ ]*node( .*)? .*api-express/test/contract.test.mts')"
