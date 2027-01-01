#!/usr/bin/env bash
# file: examples/5.9/probe-lab-b-hang.sh
# What a mutant that probe-lab-b-mutants.sh ended by a timeout does without the harness's
# --test-force-exit. Every mutant that the saved detail file (.tsv) lists as hung, or as
# killed by a test that timed out, is applied in its
# own scratch copy of acme-orders, built, and its own test files run twice under `timeout
# -k 3 420`: plainly, and with `--test-force-exit --test-timeout=20000` (a test that is
# still waiting after 20 s fails, named, and the process exits by itself). The harness's
# 600 MB heap cap stays (a mutant that allocates in a loop must not eat the machine). A
# test that waits for something the mutant never delivers ends at its own 30 s timeout:
# the plain run exits 1 with a failed test, so the mutant is detected, only slowly.
# Several waiting tests add up (each waits out its own 30 s), hence the limit of 420 s;
# a plain run that exits 124 (the limit) or 137 (killed) is a real hang: nothing ends it but
# the limit, and only the forced run ends by a failed test. A plain run that exits 0 is a
# mutant the suite does not detect at all (a slow pass: `m13`). After each run
# the script lists the processes left in that scratch copy and kills them by pid. Four
# mutants at once. It reads the LIVE tree and edits only scratch copies. Usage
# (repository root):
#   bash examples/5.9/probe-lab-b-hang.sh [detail.tsv]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.9/lab-b-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
export root real
S=$(mktemp -d)
export S
trap 'rm -rf "$S"' EXIT
D=api-nest/dist/api-nest/test
export D
export MUTATE_FILES="api-nest/src/quote/envelope.mts api-nest/src/quote/quote-client.mts api-nest/src/quote/quote.handler.mts api-nest/src/quote/quote.service.mts api-nest/src/quote/quotes.controller.mts api-nest/src/quote/service.mts api-nest/src/audit/audit-log.mts api-nest/src/audit/audit.handler.mts api-nest/src/audit/order-audit.publisher.mts api-nest/src/pipeline/app-exception.filter.mts api-nest/src/auth/bearer.guard.mts"
one() { # one mutant id (g12 or m3): its own scratch copy
  local id=$1 tool=${1:0:1} n=${1:1} sc=$S/$1/acme-orders
  mkdir -p "$sc" "$S/$1/tmp"
  cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
    "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
  rm -rf "$sc/api-nest/dist"
  ln -s "$real/node_modules" "$sc/node_modules"
  local gen="node --disable-warning=ExperimentalWarning $root/examples/5.9/mutate.mjs"
  local man="node --disable-warning=ExperimentalWarning $root/examples/5.9/lab-b-manual-mutants.mjs"
  if [ $tool = g ]; then $gen apply "$real" "$sc" "$n" > /dev/null
  else $man apply "$real" "$sc" "$n" > /dev/null; fi
  (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck > /dev/null 2>&1)
  local files=$2
  run() { # $1: extra node flags, $2: output file; sets code
    (cd "$sc" && TMPDIR=$S/$id/tmp NODE_OPTIONS=--max-old-space-size=600 \
      timeout -k 3 420 node --enable-source-maps --test $1 $files > "$2" 2>&1)
    code=$?
  }
  count() { grep -E "^ℹ $2 " "$1" | grep -oE '[0-9]+$'; }
  local code plain_code pass fail cancelled timed left="" code2 fail2 first
  run "" "$S/$id/out.txt"
  pass=$(count "$S/$id/out.txt" pass); fail=$(count "$S/$id/out.txt" fail)
  cancelled=$(count "$S/$id/out.txt" cancelled)
  timed=$(grep -c 'timed out after 30000ms' "$S/$id/out.txt")
  grep -q 'heap out of memory' "$S/$id/out.txt" && code="$code (heap cap)"
  plain_code=$code # the forced run below overwrites $code
  run "--test-force-exit --test-timeout=20000" "$S/$id/out2.txt"
  code2=$code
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
      printf '\tforced: exit %s\n' "$code2" >> "$S/$id/result.txt" ;;
    *)
      printf '%s\tplain: exit %s, fail %s, cancelled %s, 30 s timeouts %s, left %s\n' \
        "$id" "$plain_code" "${fail:-0}" "${cancelled:-0}" "$timed" \
        "$(echo $left | wc -w)" > "$S/$id/result.txt"
      printf '\tforced: exit %s, fail %s, first: %s\n' \
        "$code2" "${fail2:-0}" "${first:-none}" >> "$S/$id/result.txt" ;;
  esac
}
export -f one
own() { # the test files of the area a mutated file belongs to
  case $1 in
    */quote/envelope.mts)
      echo $D/quote-handler.test.mjs $D/quote-client.test.mjs $D/quote-service.test.mjs \
        $D/audit.test.mjs $D/hybrid.test.mjs ;;
    */quote/quote-client.mts)
      echo $D/quote-client.test.mjs $D/quote-api.test.mjs ;;
    */quote/quote.handler.mts | */quote/quote.dto.mts | */quote/quote.service.mts)
      echo $D/quote-handler.test.mjs $D/quote-service.test.mjs $D/quote-api.test.mjs \
        $D/hybrid.test.mjs ;;
    */quote/quotes.controller.mts)
      echo $D/quote-api.test.mjs ;;
    */quote/service.mts | */quote/quote.modules.mts)
      echo $D/quote-service.test.mjs $D/quote-api.test.mjs $D/audit.test.mjs \
        $D/hybrid.test.mjs ;;
    */audit/*.mts)
      echo $D/audit.test.mjs $D/quote-service.test.mjs $D/hybrid.test.mjs ;;
    */pipeline/app-exception.filter.mts | */auth/bearer.guard.mts)
      echo $D/hybrid.test.mjs $D/app-exception-filter.test.mjs $D/bearer-guard.test.mjs \
        $D/quote-api.test.mjs ;;
    */app.module.mts)
      echo $D/quote-api.test.mjs $D/audit.test.mjs $D/app-module.test.mjs \
        $D/contract.test.mjs $D/nest-host.test.mjs ;;
  esac
}
echo '$ bash examples/5.9/probe-lab-b-hang.sh'
jobs=()
while IFS=$'\t' read -r id verdict how file rest; do
  # a mutant the run called hung, or killed by a test that ended at its own timeout
  if [ "$verdict" = hung ] || [[ "$how" == *"timed out"* ]] \
     || [[ "$how" == *"slow pass"* ]]; then
    jobs+=("$id $(own "$file" | tr '\n' ' ' | sed 's/ *$//')")
  fi
done < "$tsv"
printf '%s\n' "${jobs[@]}" | xargs -P 4 -L 1 bash -c 'one "$1" "${*:2}"' _
for r in $(ls "$S"/*/result.txt | sed -E 's|.*/(.*)/result.txt|\1|' | sort -V); do
  sed -E 's/^/  /' "$S/$r/result.txt"
done
echo "mutants listed: ${#jobs[@]}"
echo "plain runs that exit 0 (a pass: the mutant is not detected without the harness \
limit): $(grep -c 'plain: exit 0,' "$S"/*/result.txt | awk -F: '{s+=$2} END {print s+0}')"
echo "plain runs ended by the 420 s limit or the kill (exit 124 or 137): \
$(grep -lE 'plain: exit (124|137)' "$S"/*/result.txt | wc -l)"
echo "processes left now: $(pgrep -fc 'api-nest/dist/.*\.test\.mjs')"
