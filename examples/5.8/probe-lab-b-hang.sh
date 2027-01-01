#!/usr/bin/env bash
# file: examples/5.8/probe-lab-b-hang.sh
# What a "hung" mutant of probe-lab-b-mutants.sh does when the harness's 25 s limit is not
# there. Every mutant that the saved detail file (.tsv) lists as hung is applied in its
# own scratch copy of acme-orders, built, and its own test files run under `timeout -k 3
# 90` with the heap cap of the harness left out. A test that waits for a gate that the
# mutant never opens ends at its own 30 s timeout: the run exits 1 with a failed test, so
# the mutant is detected, only slowly. A run that exited 124 (the 90 s limit) or 137
# (killed) would be a real hang. After each run the script lists the processes left in
# that scratch copy and kills them by pid. Four runs at once. It reads the LIVE tree and
# edits only scratch copies. Usage (repository root):
#   bash examples/5.8/probe-lab-b-hang.sh [detail.tsv]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.8/lab-b-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
export MUTATE_FILES="api-nest/src/jobs/imports.dto.mts api-nest/src/jobs/imports.service.mts api-nest/src/jobs/imports.controller.mts api-nest/src/jobs/import.processor.mts api-nest/src/jobs/jobs.module.mts"
export root real
S=$(mktemp -d)
export S
trap 'rm -rf "$S"' EXIT
D=api-nest/dist/api-nest/test
export D
one() { # one mutant id (g12 or m3): its own scratch copy
  local id=$1 tool=${1:0:1} n=${1:1} sc=$S/$1/acme-orders
  mkdir -p "$sc" "$S/$1/tmp"
  cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
    "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
  rm -rf "$sc/api-nest/dist"
  ln -s "$real/node_modules" "$sc/node_modules"
  local gen="node --disable-warning=ExperimentalWarning $root/examples/5.8/mutate.mjs"
  local man="node --disable-warning=ExperimentalWarning $root/examples/5.8/lab-b-manual-mutants.mjs"
  if [ $tool = g ]; then $gen apply "$real" "$sc" "$n" > /dev/null
  else $man apply "$real" "$sc" "$n" > /dev/null; fi
  (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck > /dev/null 2>&1)
  local files=$2
  (cd "$sc" && TMPDIR=$S/$1/tmp timeout -k 3 90 node --enable-source-maps --test $files \
    > "$S/$1/out.txt" 2>&1)
  local code=$?
  local pass fail cancelled timed left=""
  pass=$(grep -E '^ℹ pass ' "$S/$1/out.txt" | grep -oE '[0-9]+$')
  fail=$(grep -E '^ℹ fail ' "$S/$1/out.txt" | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' "$S/$1/out.txt" | grep -oE '[0-9]+$')
  timed=$(grep -c 'timed out after 30000ms' "$S/$1/out.txt")
  for pid in $(pgrep -f "api-nest/dist/.*\.test\.mjs"); do
    [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ] && left="$left $pid"
  done
  [ -n "$left" ] && kill -9 $left
  printf '%s\texit %s, pass %s fail %s cancelled %s, timed out after 30000ms: %s, left %s\n' \
    "$id" "$code" "${pass:-0}" "${fail:-0}" "${cancelled:-0}" "$timed" "$(echo $left | wc -w)" \
    > "$S/$1/result.txt"
}
export -f one
own() {
  case $1 in
    */jobs/imports.* | */jobs/import.processor.mts)
      echo $D/imports.test.mjs $D/imports-service.test.mjs $D/jobs-shutdown.test.mjs ;;
    */jobs/jobs.module.mts)
      echo $D/jobs-shutdown.test.mjs $D/imports.test.mjs $D/nightly-export.test.mjs \
        $D/order-stored.test.mjs $D/jobs-module.test.mjs $D/app-module.test.mjs ;;
  esac
}
echo '$ bash examples/5.8/probe-lab-b-hang.sh'
jobs=()
while IFS=$'\t' read -r id verdict how file rest; do
  [ "$verdict" = hung ] && jobs+=("$id $(own "$file" | tr '\n' ' ' | sed 's/ *$//')")
done < "$tsv"
printf '%s\n' "${jobs[@]}" | xargs -P 4 -L 1 bash -c 'one "$1" "${*:2}"' _
cat "$S"/*/result.txt | sort -V | sed -E 's/^/  /'
echo "hung mutants listed: ${#jobs[@]}"
echo "ended by the 90 s limit or the kill (exit 124 or 137): \
$(cat "$S"/*/result.txt | grep -cE 'exit (124|137),')"
echo "processes left now: $(pgrep -fc 'api-nest/dist/.*\.test\.mjs')"
