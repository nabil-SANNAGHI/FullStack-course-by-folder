#!/usr/bin/env bash
# file: examples/4.11/probe-lab-b-mutants.sh
# Lab B mutants (Section 4.11.12), run ONE AT A TIME in a scratch copy of acme-orders.
# Two sources: every sixth candidate of the generator (mutate.mjs, run on start-app.mts,
# cluster-stop.mts and serve-prod.mts through MUTATE_FILES) and the hand-written list of
# lab-b-manual-mutants.mjs (semantic changes, and lines of the Dockerfile, the ignore
# file and the pod). The module's own test file runs first; the spawn tests
# (serve-prod) only for what survives it; the container files only meet
# container-files.test.mts. `timeout -k` ends a hang; after every mutant the script
# lists the processes still alive in the scratch copy and kills them by pid. The real
# tree is never edited: the end prints its hashes before and after.
# Usage (repository root): bash examples/4.11/probe-lab-b-mutants.sh [detail-file]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
detail=${1:-/dev/null}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
export MUTATE_FILES="server/src/app/start-app.mts server/src/cluster/cluster-stop.mts server/bin/serve-prod.mts"
gen="node --disable-warning=ExperimentalWarning $root/examples/4.11/mutate.mjs"
man="node $root/examples/4.11/lab-b-manual-mutants.mjs"
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc"
cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" "$sc/"
ln -s "$real/node_modules" "$sc/node_modules"
files="$MUTATE_FILES server/Dockerfile server/Dockerfile.dockerignore server/deploy/pod.yaml"
lab_hash() { (cd "$real" && sha256sum $files server/test/*.test.mts \
  server/test/fixtures/stuck-app.mts | sha256sum); }
tree_hash() { (cd "$root" && { git status --porcelain -- acme-orders; \
  git diff -- acme-orders; } | sha256sum); }
: > "$detail"
LAB0=$(lab_hash); TREE0=$(tree_hash)
STRICT='^[^ ]*node( .*)? .*(serve-prod\.mts|stuck-app\.mts|server/test/[a-z-]+\.test\.mts)'
leftover() { # kills by pid what the scratch copy left behind; prints the count
  local pids="" pid
  for pid in $(pgrep -f "$STRICT"); do
    [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ] && pids="$pids $pid"
  done
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
tests() { # exit code, failed and cancelled counts of node --test on the given files
  (cd "$sc" && timeout -k 3 20 node --test "$@" > $S/out.txt 2>&1)
  code=$?
  failed=$(grep -E '^ℹ fail ' $S/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $S/out.txt | grep -oE '[0-9]+$')
}
dead() { # hung when ended by timeout (124) or its kill (137); killed when a test failed
  [ $code -eq 124 ] || [ $code -eq 137 ] && { echo hung; return; }
  [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ] && { echo killed; return; }
  echo survived
}
SPAWN=server/test/serve-prod.test.mts
unit() {
  case $1 in
    */start-app.mts) echo server/test/start-app.test.mts ;;
    */cluster-stop.mts) echo server/test/cluster-stop.test.mts ;;
    */serve-prod.mts) echo $SPAWN ;;
    */Dockerfile|*/Dockerfile.dockerignore|*/pod.yaml)
      echo server/test/container-files.test.mts ;;
  esac
}
ALL="server/test/start-app.test.mts server/test/cluster-stop.test.mts $SPAWN \
server/test/container-files.test.mts"
echo '$ bash examples/4.11/probe-lab-b-mutants.sh'
tests $ALL
echo "baseline in the scratch copy: $(grep -E '^ℹ (pass|fail) ' $S/out.txt | tr '\n' ' ')" \
  "processes left: $(leftover)"
: > $S/verdicts.tsv
{
  $gen list "$real" | python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    if m["id"] % 6: continue
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("g%d" % m["id"], "gen", m["file"], m["line"],
        m["cls"], m.get("skip", ""), m["from"], m["to"])))
'
  $man list "$real" | python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("m%d" % m["id"], "man", m["file"], m["line"],
        m["cls"], "", m["from"], m["to"])))
'
} > $S/list.tsv
while IFS=$'\x1f' read -r id src file line cls skip from to; do
  verdict=""; how=""; left=0
  if [ -n "$skip" ]; then
    verdict=skipped; how=$skip
  else
    if [ $src = gen ]; then applied=$($gen apply "$real" "$sc" "${id#g}")
    else applied=$($man apply "$real" "$sc" "${id#m}"); fi
    if [ "$applied" != ok ]; then
      verdict=skipped; how="does not parse"
    else
      tests "$(unit "$file")"; verdict=$(dead); how="unit tests"
      if [ "$verdict" = survived ]; then
        case $file in
          */start-app.mts|*/cluster-stop.mts)
            tests $SPAWN; verdict=$(dead); how="spawn tests" ;;
        esac
      fi
      [ "$verdict" = hung ] && how="$how (timeout, exit $code)"
      left=$(leftover)
      cp "$real/$file" "$sc/$file"
    fi
  fi
  [ "$left" -gt 0 ] && how="$how, LEFT $left by pid"
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$id" "$verdict" "$how" "$file" "$line" \
    "$cls" "$from" "$to" >> $S/verdicts.tsv
  echo "$id $verdict ($how) ${file##*/}:$line $cls: $from => $to" >> $detail
done < $S/list.tsv
node "$root/examples/4.11/mutants-report.mjs" $S/verdicts.tsv \
  "$root/examples/4.11/lab-b-mutant-reasons.tsv"
for f in $files; do cmp -s "$real/$f" "$sc/$f" || echo "scratch file differs: $f"; done
echo "lab files in the repository unchanged: $([ "$LAB0" = "$(lab_hash)" ] && echo yes || echo NO)"
echo "git status and diff of acme-orders unchanged: \
$([ "$TREE0" = "$(tree_hash)" ] && echo yes || echo NO)"
echo "processes left now: $(leftover)"
