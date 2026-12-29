#!/usr/bin/env bash
# file: examples/5.1/probe-v4v5.sh
# WARNING: this script overwrites v4v5-compare-output.txt and v4v5-history-output.txt
# (and their -run1 twins) in examples/5.1; run it to re-save them, then read `git diff`.
# Runs v4v5-compare.mts against Express 5.3.0 (the repository's) and against Express
# 4.22.3 (installed in a temporary folder that is deleted on exit), twice, and saves
# the History.md lines that Section 5.1.9 quotes (fetched from the Express repository;
# "not run" when unreachable). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
repo=$(pwd)
out=examples/5.1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(cd "$work" && echo '{"name":"probe","private":true,"type":"module"}' > package.json \
  && timeout 120 npm install --no-audit --no-fund --ignore-scripts --save-exact \
    express@4.22.3 >npm.log 2>&1) && have4=yes || have4=no
[ "$have4" = yes ] && cp "$repo/$out/v4v5-compare.mts" "$work/"
for r in "" "-run1"; do
  {
    echo "\$ bash examples/5.1/probe-v4v5.sh"
    env -u NODE_ENV timeout 30 node $out/v4v5-compare.mts 2>&1
    echo
    if [ "$have4" = yes ]; then
      (cd "$work" && env -u NODE_ENV timeout 30 node v4v5-compare.mts 2>&1)
    else
      echo "express 4.22.3: not run (npm install failed)"
    fi
  } > $out/v4v5-compare-output$r.txt
  {
    echo "# lines kept from Express History.md (raw.githubusercontent.com, master)"
    if timeout 30 curl -sf -o "$work/History.md" \
        https://raw.githubusercontent.com/expressjs/express/master/History.md; then
      grep -E 'The prior release \(5\.2\.0\)|status\(\)` accepts only|"query parser" setting to|no longer always init|^ +- .(res\.json\(obj, status\)|res\.send\(body, status\)|res\.send\(status\)|req\.param\(\))' \
        "$work/History.md" | sed -E 's/^ *[*-] +//; s/ related to.*//; s/, and input.*//'
    else
      echo "not run (History.md unreachable)"
    fi
  } > $out/v4v5-history-output$r.txt
done
for f in compare history; do
  diff $out/v4v5-$f-output.txt $out/v4v5-$f-output-run1.txt && echo "$f: two runs identical"
done
pgrep -f '^[^ ]*node .*examples/5.1/' || true   # prints nothing when none is left
