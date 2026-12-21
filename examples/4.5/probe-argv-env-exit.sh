#!/usr/bin/env bash
# file: examples/4.5/probe-argv-env-exit.sh
# Runs the 4.5.10 examples twice. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
for r in "" "-run1"; do
  {
    echo "node $(node -v)"
    echo '$ timeout 10 node --no-warnings examples/4.5/argv.mts -f a.txt -v --tag x rest'
    timeout 10 node --no-warnings $out/argv.mts -f a.txt -v --tag x rest
  } > $out/argv-env-exit-argv-output$r.txt 2>&1
  {
    echo '$ timeout 10 node examples/4.5/env.mts'
    timeout 10 node $out/env.mts
  } > $out/argv-env-exit-env-output$r.txt 2>&1
  {
    for mode in natural exitCode exit exit-bare throw reject string bad 256 both; do
      echo "\$ timeout 10 node examples/4.5/exits.mts $mode; echo \$?"
      timeout 10 node $out/exits.mts $mode 2> /tmp/exits-err.$$ ; echo $?
      grep -o "ERR_INVALID_ARG_TYPE\|Error: boom" /tmp/exits-err.$$ | sort -u
    done
    rm -f /tmp/exits-err.$$
  } > $out/argv-env-exit-exits-output$r.txt 2>&1
  {
    echo '$ timeout 10 node examples/4.5/os.mts; echo $?'
    timeout 10 node $out/os.mts; echo $?
    echo '$ TMPDIR=/var/tmp timeout 10 node examples/4.5/os.mts; echo $?'
    TMPDIR=/var/tmp timeout 10 node $out/os.mts; echo $?
  } > $out/argv-env-exit-os-output$r.txt 2>&1
done
for k in argv env exits os; do
  f=$out/argv-env-exit-$k-output
  diff -q $f.txt $f-run1.txt && echo "$k identical"
done
