#!/usr/bin/env bash
# file: examples/4.1/probe-tty.sh
# Section 4.1.4: getActiveResourcesInfo() with stdout as a file, a pipe and a
# pseudo-terminal (script -qec). Colour codes and carriage returns are stripped.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
clean() { sed -e 's/\x1b\[[0-9;]*m//g' -e 's/\r$//'; }
raw='console.log("x"); console.log(process.getActiveResourcesInfo())'
out=$(mktemp)
echo "$ node -e '$raw'   (stdout is a file)"
node -e "$raw" > "$out"; tail -n 1 "$out"
echo "$ node -e '$raw'   (stdout is a pipe)"
node -e "$raw" | tail -n 1
echo "$ node -e '$raw'   (stdout is a pseudo-terminal)"
script -qec "node -e '$raw'" /dev/null | clean | tail -n 1
for target in file pipe terminal; do
  echo "$ node examples/4.1/liveness.mts   (stdout is a $target)"
  case $target in
    file) node examples/4.1/liveness.mts > "$out"; cat "$out" ;;
    pipe) node examples/4.1/liveness.mts | cat ;;
    terminal) script -qec "node examples/4.1/liveness.mts" /dev/null | clean ;;
  esac
done
echo "$ node examples/4.1/clinic/stray-interval.mts broken   (stdout is a terminal)"
script -qec "timeout 3 node examples/4.1/clinic/stray-interval.mts broken" /dev/null \
  | clean
rm -f "$out"
