#!/usr/bin/env bash
# file: examples/4.5/probe-standard-streams.sh
# Runs the 4.5.9 examples twice and compares the outputs. Run from the repo root.
# The pseudo-terminal runs use script(1); the sandbox has no real terminal.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
tmp=$(mktemp -d)
head -c 200000 /dev/zero | tr '\0' 'y' > "$tmp/in.txt"
clean() { sed -e 's/\x1b\[[0-9;]*[A-Za-z]//g' -e 's/\r$//'; }
for r in "" "-run1"; do
  {
    echo "node $(node -v)"
    echo '$ timeout 10 node examples/4.5/stdio.mts < in.txt 2>&1 | cat   (pipe out)'
    timeout 10 node $out/stdio.mts < "$tmp/in.txt" 2>&1 | cat
    echo '$ echo | timeout 10 node examples/4.5/stdio.mts > out.txt 2> err.txt'
    echo | timeout 10 node $out/stdio.mts > "$tmp/o.txt" 2> "$tmp/e.txt"
    echo "(stdin pipe; stdout file:)"; cat "$tmp/o.txt"; echo "(stderr file:)"; cat "$tmp/e.txt"
    echo '$ timeout 10 node examples/4.5/stdio.mts < in.txt > out.txt 2> err.txt'
    timeout 10 node $out/stdio.mts < "$tmp/in.txt" > "$tmp/o.txt" 2> "$tmp/e.txt"; cat "$tmp/o.txt"
    echo "(stderr file:)"; cat "$tmp/e.txt"
    echo '$ script -qec "timeout 10 node examples/4.5/stdio.mts" /dev/null < /dev/null'
    script -qec "timeout 10 node $out/stdio.mts" /dev/null < /dev/null | clean
  } > $out/standard-streams-stdio-output$r.txt 2>&1
  {
    for sink in pipe file; do
      for mode in exit natural; do
        echo "\$ timeout 20 node examples/4.5/bigout.mts $mode 2> err.txt | wc -c   ($sink)"
        if [ $sink = pipe ]; then
          timeout 20 node $out/bigout.mts $mode 2> "$tmp/e.txt" | wc -c
        else
          timeout 20 node $out/bigout.mts $mode 2> "$tmp/e.txt" > "$tmp/big.bin"
          wc -c < "$tmp/big.bin"
        fi
        cat "$tmp/e.txt"
      done
    done
  } > $out/standard-streams-bigout-output$r.txt 2>&1
  {
    for mode in "console" "write" "handler" "console paced"; do
      echo "\$ timeout 20 node examples/4.5/epipe.mts $mode 2> err.txt | head -1 | wc -c"
      timeout 20 node $out/epipe.mts $mode 2> "$tmp/e.txt" | head -1 | wc -c
      timeout 20 node $out/epipe.mts $mode 2> "$tmp/e.txt" | head -1 > /dev/null
      echo "node exit: ${PIPESTATUS[0]}"
      grep -o "Unhandled 'error' event\|write EPIPE" "$tmp/e.txt" | sort -u
    done
  } > $out/standard-streams-epipe-output$r.txt 2>&1
  {
    echo '$ timeout 10 node examples/4.5/stdin.mts < in.txt'
    timeout 10 node $out/stdin.mts < "$tmp/in.txt"
    echo '$ cat in.txt | timeout 10 node examples/4.5/stdin.mts'
    cat "$tmp/in.txt" | timeout 10 node $out/stdin.mts
    echo '$ timeout 10 node examples/4.5/stdin.mts < /dev/null'
    timeout 10 node $out/stdin.mts < /dev/null
    echo '$ sleep 4 | script -qec "timeout 2 node examples/4.5/stdin.mts" /dev/null'
    sleep 4 | timeout 8 script -qec "timeout 2 node $out/stdin.mts" /dev/null | clean
    echo "script exit (the node exit code): ${PIPESTATUS[1]}"
  } > $out/standard-streams-stdin-output$r.txt 2>&1
done
for f in stdio bigout epipe stdin; do
  diff $out/standard-streams-$f-output.txt $out/standard-streams-$f-output-run1.txt \
    && echo "$f: two runs identical"
done
rm -rf "$tmp"
