#!/usr/bin/env bash
# file: examples/5.10/probe-lab-a-hang.sh
# What a "hung" mutant of probe-lab-a-mutants.sh does when the harness's 60 s limit is not
# there. Every mutant that the saved detail file (.tsv) lists as hung is applied in its
# own scratch copy of acme-orders, built, and its own test files run twice under `timeout
# -k 3 300`: plainly (exit code kept in `plain_code`), and with `--test-force-exit
# --test-timeout=20000` (exit code kept apart in `forced_code`: the 5.9 script let the
# second run overwrite the first one's code). The harness's 600 MB heap cap stays. A test
# that waits for something the mutant never delivers ends at its own 30 s timeout: the
# plain run exits 1 with a failed test, so the mutant is detected, only slowly. A plain
# run that exits 124 (the limit) or 137 (killed) is a real hang: nothing ends it but the
# limit. A plain run that exits 0 is a SURVIVOR, never a hang, even a slow one: the
# script prints how many there are, and the mutant table must then list them as
# survivors. After each run the script lists the processes left in that scratch copy
# and kills them by pid. Four mutants at once. It reads the LIVE tree and edits only
# scratch copies. Usage (repository root):
#   bash examples/5.10/probe-lab-a-hang.sh [detail.tsv]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.10/lab-a-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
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
  local gen="node --disable-warning=ExperimentalWarning $root/examples/5.10/mutate.mjs"
  local man="node --disable-warning=ExperimentalWarning $root/examples/5.10/lab-a-manual-mutants.mjs"
  if [ $tool = g ]; then $gen apply "$real" "$sc" "$n" > /dev/null
  else $man apply "$real" "$sc" "$n" > /dev/null; fi
  (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck > /dev/null 2>&1)
  local files=$2
  run() { # $1: extra node flags, $2: output file; sets rc
    (cd "$sc" && TMPDIR=$S/$id/tmp NODE_OPTIONS=--max-old-space-size=600 \
      timeout -k 3 300 node --enable-source-maps --test $1 $files > "$2" 2>&1)
    rc=$?
  }
  count() { grep -E "^ℹ $2 " "$1" | grep -oE '[0-9]+$'; }
  local rc plain_code forced_code pass fail cancelled timed left="" fail2 first
  run "" "$S/$id/out.txt"
  plain_code=$rc
  pass=$(count "$S/$id/out.txt" pass); fail=$(count "$S/$id/out.txt" fail)
  cancelled=$(count "$S/$id/out.txt" cancelled)
  timed=$(grep -c 'timed out after 30000ms' "$S/$id/out.txt")
  grep -q 'heap out of memory' "$S/$id/out.txt" && plain_code="$plain_code (heap cap)"
  run "--test-force-exit --test-timeout=20000" "$S/$id/out2.txt"
  forced_code=$rc
  fail2=$(count "$S/$id/out2.txt" fail)
  first=$(grep -m1 -E '^ *✖ ' "$S/$id/out2.txt" | sed -E 's/^ *✖ //; s/ \([0-9.]+ms\)//' | cut -c1-50)
  for pid in $(pgrep -f "api-nest/dist/.*\.test\.mjs"); do
    [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ] && left="$left $pid"
  done
  [ -n "$left" ] && kill -9 $left
  case $plain_code in
    124* | 137*) # ended by the limit: the counts of a run that was cut short vary, so
      # they are not printed (which test was waiting when `timeout` sent TERM is chance)
      printf '%s\tplain: exit %s, ended by the limit, left %s\n' \
        "$id" "$plain_code" "$(echo $left | wc -w)" > "$S/$id/result.txt"
      printf '\tforced: exit %s\n' "$forced_code" >> "$S/$id/result.txt" ;;
    *)
      printf '%s\tplain: exit %s, fail %s, cancelled %s, 30 s timeouts %s, left %s\n' \
        "$id" "$plain_code" "${fail:-0}" "${cancelled:-0}" "$timed" \
        "$(echo $left | wc -w)" > "$S/$id/result.txt"
      printf '\tforced: exit %s, fail %s, first: %s\n' \
        "$forced_code" "${fail2:-0}" "${first:-none}" >> "$S/$id/result.txt" ;;
  esac
}
export -f one
own() { # the test files of the area a mutated file belongs to
  case $1 in
    */observability/nest-logger.mts)
      echo $D/nest-logger.test.mjs $D/nest-boot-log.test.mjs ;;
    */observability/readiness.indicator.mts | */observability/health-details.controller.mts)
      echo $D/health-details.test.mjs ;;
    */observability/observability.module.mts)
      echo $D/health-details.test.mjs $D/shutdown-owner.test.mjs ;;
    */src/nest-host.mts)
      echo $D/nest-boot-log.test.mjs $D/health-details.test.mjs \
        $D/shutdown-owner.test.mjs $D/nest-host.test.mjs ;;
    */startup/startup-log.service.mts)
      echo $D/nest-boot-log.test.mjs $D/shutdown-owner.test.mjs $D/lifecycle.test.mjs ;;
    */core/core.module.mts)
      echo $D/nest-logger.test.mjs $D/nest-boot-log.test.mjs $D/core-module.test.mjs ;;
    */app.module.mts)
      echo $D/health-details.test.mjs $D/app-module.test.mjs $D/contract.test.mjs \
        $D/nest-host.test.mjs ;;
    */bin/serve-nest.mts)
      echo $D/serve-nest.test.mjs ;;
  esac
}
echo '$ bash examples/5.10/probe-lab-a-hang.sh'
jobs=()
while IFS=$'\t' read -r id verdict how file rest; do
  # hung, or a slow pass that the harness's limit ended (F-01 of the 5.9 review: m13)
  if [ "$verdict" = hung ] || [[ "$how" == *"slow pass"* ]]; then
    case $how in
      other*) jobs+=("$id $D/*.test.mjs") ;;
      *) jobs+=("$id $(own "$file" | tr '\n' ' ' | sed 's/ *$//')") ;;
    esac
  fi
done < "$tsv"
printf '%s\n' "${jobs[@]}" | xargs -P 4 -L 1 bash -c 'one "$1" "${*:2}"' _
for r in $(ls "$S"/*/result.txt | sed -E 's|.*/(.*)/result.txt|\1|' | sort -V); do
  sed -E 's/^/  /' "$S/$r/result.txt"
done
echo "mutants listed: ${#jobs[@]}"
echo "plain runs that exit 0 (a pass: the mutant SURVIVES, slowly or not): $(grep -c 'plain: exit 0,' "$S"/*/result.txt | awk -F: '{s+=$2} END {print s+0}')"
echo "plain runs ended by the 300 s limit or the kill (exit 124 or 137): \
$(grep -lE 'plain: exit (124|137)' "$S"/*/result.txt | wc -l)"
echo "processes left now: $(pgrep -fc 'api-nest/dist/.*\.test\.mjs')"
