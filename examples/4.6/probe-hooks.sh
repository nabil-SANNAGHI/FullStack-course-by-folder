#!/usr/bin/env bash
# file: examples/4.6/probe-hooks.sh
# Runs the 4.6.9 cases twice and diffs the runs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
nl=$'\n'
t="2>&1 | sed -f examples/4.6/trim.sed; \\${nl}  echo \"exit \${PIPESTATUS[0]}\""
declare -A show=(
  [pool]="x=$out/pool.mts m=\"plain resource bind emitter\"${nl}"\
"for i in \$m; do echo \$i:; node \$x \$i; done"
  [ids]="x=$out/hooks.mts m=\"ids count\"${nl}"\
"for i in \$m; do echo \$i:; node \$x \$i; done"
  [docs]="for f in mts cjs; do node $out/docs-promise.\$f; done"
  [throw]="node $out/hooks.mts throw $t"
  [console]="node $out/hooks.mts console $t"
  [channel]="node $out/channel.mts"
)
keys="pool ids docs throw console channel"
for r in "" "-run1"; do
  for k in $keys; do
    { sed '1s/^/$ /; 2,$ { /^  echo /! s/^/$ / }' <<<"${show[$k]}"
      timeout 60 bash -c "${show[$k]}" 2>&1; } > $out/hooks-$k-output$r.txt
  done
done
for k in $keys; do
  diff $out/hooks-$k-output.txt $out/hooks-$k-output-run1.txt &&
    echo "$k: two runs identical"
done
