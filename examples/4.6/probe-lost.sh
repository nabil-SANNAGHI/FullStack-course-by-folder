#!/usr/bin/env bash
# file: examples/4.6/probe-lost.sh
# Runs the 4.6.8 cases twice (default, then a diff against --no-async-context-frame).
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
e=examples/4.6/run-enter.mts
l=examples/4.6/lost-context.mts
f=--no-async-context-frame
nl=$'\n'
declare -A cmd=(
  [enter]="x=$e m=\"enter run scope\"${nl}for i in \$m; do echo \$i:; node \$x \$i; done"
  [enter-diff]="x=$e f=$f m=\"enter run scope\"${nl}"\
"for i in \$m; do diff <(node \$x \$i) <(node \$f \$x \$i) && echo \$i same; done"
  [lost]="x=$l m=\"emitter repair queue once\"${nl}"\
"for i in \$m; do echo \$i:; node \$x \$i; done"
  [lost-diff]="x=$l f=$f m=\"emitter repair queue once\"${nl}"\
"for i in \$m; do diff <(node \$x \$i) <(node \$f \$x \$i) && echo \$i same; done"
)
keys="enter enter-diff lost lost-diff"
for r in "" "-run1"; do
  for k in $keys; do
    { sed 's/^/$ /' <<<"${cmd[$k]}"; timeout 120 bash -c "${cmd[$k]}" 2>&1; } \
      > $out/lost-$k-output$r.txt
  done
done
for k in $keys; do
  diff $out/lost-$k-output.txt $out/lost-$k-output-run1.txt &&
    echo "$k: two runs identical"
done
