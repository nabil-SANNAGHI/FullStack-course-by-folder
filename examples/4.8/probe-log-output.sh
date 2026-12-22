#!/usr/bin/env bash
# file: examples/4.8/probe-log-output.sh
# Runs the 4.8.9 examples twice. Stable lines go to log-output-output*.txt (diffed);
# sampled sizes and counts go to log-output-samples*.txt (not diffed).
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
tmp=$(mktemp -d)
for r in "" "-run1"; do
  : > $out/log-output-output$r.txt; : > $out/log-output-samples$r.txt
  {
    echo "node $(node -v)"
    echo '$ node -e "console.log(1); console.error(2)" 2>/dev/null'
    node -e "console.log('to stdout'); console.error('to stderr')" 2>/dev/null
  } >> $out/log-output-output$r.txt
  for dest in "/dev/null" "$tmp/file.txt"; do
    timeout 30 node $out/log-burst.mts natural > "$dest" 2> $tmp/err.txt
    if [ "$dest" = /dev/null ]; then label="/dev/null"; else label="a file"; fi
    { echo "to $label:"; cat $tmp/err.txt; } >> $out/log-output-samples$r.txt
  done
  echo "lines in file: $(wc -l < $tmp/file.txt)" >> $out/log-output-output$r.txt
  for mode in natural exit exitcode callback; do
    timeout 30 node $out/log-burst.mts $mode 2> $tmp/err.txt \
      | timeout 30 node $out/slow-reader.mts > $tmp/reader.txt
    code=${PIPESTATUS[0]}
    got=$(sed 's/reader: \([0-9]*\) lines/\1/' $tmp/reader.txt)
    { echo "pipe, $mode: exit $code, delivered $got"; cat $tmp/err.txt; } \
      >> $out/log-output-samples$r.txt
    if [ "$got" = 20000 ]; then all=all; else all="fewer than 20000"; fi
    echo "pipe, $mode: exit $code, $all delivered" >> $out/log-output-output$r.txt
  done
done
rm -rf $tmp
diff $out/log-output-output.txt $out/log-output-output-run1.txt \
  && echo "log-output: stable runs identical"
