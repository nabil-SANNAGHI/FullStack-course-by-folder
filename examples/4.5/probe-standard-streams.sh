#!/usr/bin/env bash
# file: examples/4.5/probe-standard-streams.sh
# Runs the 4.5.9 examples twice and compares the outputs. Run from the repo root.
# Every command is run exactly as printed in the book, from a scratch folder that
# holds in.txt and a link to examples/. The pseudo-terminal runs use script(1); the
# sandbox has no real terminal.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=$PWD/examples/4.5
tmp=$(mktemp -d)
ln -s "$PWD/examples" "$tmp/examples"
cd "$tmp"
head -c 200000 /dev/zero | tr '\0' y > in.txt
clean() { sed -e 's/\x1b\[[0-9;]*[A-Za-z]//g' -e 's/\r$//'; }
# run "command text": print it as a prompt line, then run exactly that text
run() { echo "\$ $1"; eval "$1" 2>&1; }
for r in "" "-run1"; do
  {
    echo "node $(node -v)"
    run 'timeout 10 node examples/4.5/stdio.mts < in.txt 2>&1 | cat   # pipe out'
    run 'echo | timeout 10 node examples/4.5/stdio.mts > out.txt 2> err.txt; \
  cat out.txt err.txt'
    run 'timeout 10 node examples/4.5/stdio.mts < in.txt > out.txt 2> err.txt; \
  cat out.txt err.txt'
    run 'script -qec "timeout 10 node examples/4.5/stdio.mts" /dev/null \
  < /dev/null' | clean
  } > $out/standard-streams-stdio-output$r.txt 2>&1
  {
    for mode in exit natural; do
      run "timeout 20 node examples/4.5/bigout.mts $mode 2> err.txt \\
  | wc -c; cat err.txt   # pipe"
    done
    for mode in exit natural; do
      run "timeout 20 node examples/4.5/bigout.mts $mode > big.bin \\
  2> err.txt; wc -c < big.bin; cat err.txt   # file"
    done
  } > $out/standard-streams-bigout-output$r.txt 2>&1
  {
    for mode in "console" "write" "handler" "console paced"; do
      run "timeout 20 node examples/4.5/epipe.mts $mode 2> err.txt | head -1 \\
  | wc -c; echo \"node exit: \${PIPESTATUS[0]}\"; \\
  grep -o \"Unhandled 'error' event\\|write EPIPE\" err.txt | sort -u"
    done
  } > $out/standard-streams-epipe-output$r.txt 2>&1
  {
    run 'timeout 10 node examples/4.5/stdin.mts < in.txt'
    run 'cat in.txt | timeout 10 node examples/4.5/stdin.mts'
    run 'timeout 10 node examples/4.5/stdin.mts < /dev/null'
    run 'sleep 4 | script -qec "timeout 2 node examples/4.5/stdin.mts" /dev/null; \
  echo "script exit: ${PIPESTATUS[1]}"' | clean
  } > $out/standard-streams-stdin-output$r.txt 2>&1
done
cd "$OLDPWD"
for f in stdio bigout epipe stdin; do
  diff $out/standard-streams-$f-output.txt $out/standard-streams-$f-output-run1.txt \
    && echo "$f: two runs identical"
done
rm -rf "$tmp"
