#!/usr/bin/env bash
# file: examples/4.10/probe-lab-a-mutants.sh
# Mutants of Lab A (Section 4.10.11): one deliberate bug each, applied in a SCRATCH COPY
# of acme-orders (made here with a node_modules link), never in the repository. The five
# Lab A test files must fail, or the mutant is a survivor. A survivor whose lines are
# wiring in bin/serve-diag.mts is also run against the demo. A mutant that hangs is ended
# by `timeout` (exit 124); after EVERY mutant the script lists the processes whose
# working directory is the scratch copy, kills them by pid and reports them, and counts
# what the run left in the scratch temp folder (TMPDIR points there). Run from the
# repository root. Never run two copies at once. The last lines check that the real tree
# is unchanged. Ports 3671 (the order server's default), 3672 (the diagnostics default,
# which the "wrong port passed" mutant binds), 3685 and 3686 must be free. The tests use
# ports the operating system picks; the demo (run for some survivors) uses 3685-3688.
repo=$(cd "$(dirname "$0")/../.." && pwd)
cd "$repo" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
[ -f examples/4.10/lab-a-demo-output.txt ] ||
  { echo "run examples/4.10/probe-lab-a.sh first: it saves the demo output"; exit 1; }
for p in 3671 3672 3685 3686; do
  [ "$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)" = 000 ] ||
    { echo "port $p is in use"; exit 1; }
done
S=$(mktemp -d)
export TMPDIR=$S/tmp
mkdir -p $TMPDIR $S/acme-orders
for f in package.json tsconfig.json src server; do cp -r acme-orders/$f $S/acme-orders/; done
ln -s $repo/acme-orders/node_modules $S/acme-orders/node_modules
BK=$S/original
mkdir -p $BK
A=$S/acme-orders
CFG=server/src/diag/diag-config.mts
MS=server/src/diag/memory-sampler.mts
ST=server/src/diag/snapshot-trigger.mts
DS=server/src/diag/diag-server.mts
SD=server/bin/serve-diag.mts
TC=server/test/diag-config.test.mts
TM=server/test/memory-sampler.test.mts
TT=server/test/snapshot-trigger.test.mts
TD=server/test/diag-server.test.mts
TS=server/test/serve-diag.test.mts
FILES="$CFG $MS $ST $DS $SD $TC $TM $TT $TD $TS"
for f in $FILES; do mkdir -p $BK/$(dirname $f); cp $A/$f $BK/$f; done
cd $A || exit 1
lab_hash() { (cd $repo && md5sum $(for f in $FILES; do echo acme-orders/$f; done) \
  | md5sum | cut -c1-12); }
tree_hash() { (cd $repo && { git status --porcelain -- acme-orders; \
  git diff -- acme-orders; } | md5sum | cut -c1-12); }
LAB0=$(lab_hash); TREE0=$(tree_hash)
trap 'rm -rf "$S"' EXIT
restore() { for f in $FILES; do cp $BK/$f $A/$f; done; }
total=0; survived=0; leaks=0; names=(); demo_caught=0
TESTS="$TC $TM $TT $TD $TS"
DEMO_OUT=$repo/examples/4.10/lab-a-demo-output.txt

mutate() { # file, old text, new text: fail loudly when the old text is not there
  python3 - "$1" "$2" "$3" <<'PY'
import sys
path, old, new = sys.argv[1:4]
text = open(path).read()
if text.count(old) != 1:
    sys.exit(f"pattern not found exactly once: {old}")
open(path, "w").write(text.replace(old, new))
PY
}
leftover() { # kills by pid what the run left behind; prints how many
  local pids="" pid
  for pid in $(pgrep -x node); do
    case "$(readlink /proc/$pid/cwd 2>/dev/null)" in $S*) pids="$pids $pid";; esac
  done
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
apply() { # label, then (file, old, new) triples; returns 1 on a bad pattern
  local label=$1; shift
  restore
  while [ $# -ge 3 ]; do mutate "$1" "$2" "$3" || { echo "BAD PATTERN: $label"; return 1; }
    shift 3; done
}
execute() { # sets code, failed, cancelled, limit, left, junk
  rm -rf $TMPDIR; mkdir -p $TMPDIR
  timeout -k 5 ${LIMIT:-45} node --test $TESTS > $S/out.txt 2>&1
  code=$?
  failed=$(grep -E '^ℹ fail ' $S/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $S/out.txt | grep -oE '[0-9]+$')
  limit=$(grep -c 'timed out after' $S/out.txt)
  left=$(leftover)
  junk=$(ls $TMPDIR | wc -l)
}
exit_check() { # does a never-stopped sampler let the process end?
  cat > $A/server/exit-check.mts <<'TS'
import { createMemorySampler } from "./src/diag/memory-sampler.mts";
createMemorySampler({ intervalMs: 1_000, capacity: 2 }); // never stopped
TS
  timeout -k 2 5 node $A/server/exit-check.mts; local c=$?
  rm -f $A/server/exit-check.mts
  [ $c -eq 0 ] && echo "exit-check: the process ended" ||
    echo "exit-check: still running after 5 s (killed, exit $c)"
}
demo_differs() { # the demo, from the scratch copy, against the saved output
  (cd $S && timeout 60 env -u NODE_OPTIONS node $repo/examples/4.10/lab-a-demo.mts \
    > $S/demo.txt 2>&1)
  leftover > /dev/null
  ! diff -q <(tail -n +2 $DEMO_OUT) $S/demo.txt > /dev/null
}
reason() { # a survivor's true reason (written after reading the first run)
  case "$1" in
    "undefined entries not filtered")
      echo "equivalent: zod reads an undefined value as absent (test 1 asserts it)" ;;
    "heapUsed read from the heap total"|"heapTotal read from the used heap")
      echo "the test asserts heapUsed <= heapTotal and equal readings pass; a strict <" \
        "held in every run here, but V8 does not promise it" ;;
    "mkdir mode 755")
      echo "same end state: chmod to 0700 follows at once; only the instant between" \
        "the two calls differs, which no test can see" ;;
    "default heapUsed is the heap total")
      echo "the real-heap tests use limits of 1 byte and 4 GiB: both fields fall on" \
        "the same side of each" ;;
    "token: md5 digests")
      echo "same behaviour: any hash gives equal-length buffers; no test can, or need," \
        "tell the hash" ;;
    "memory: no sample reads as undefined")
      echo "reachable only with capacity 0 (the demo's empty-sampler mutant shows it);" \
        "no test builds such a sampler" ;;
    "any error treated as a configuration error")
      echo "unreachable: loadDiagConfig throws only ConfigError" ;;
    "endpoint started without a token check in the launcher"|\
    "endpoint started without a folder check in the launcher")
      echo "unreachable: the schema already refuses an enabled endpoint without a token" \
        "or a folder, so the launcher's own check never decides (tests 2 and 3 of" \
        "serve-diag.test.mts show the refusal)" ;;
    "log line shows the token")
      echo "the logger redacts the key DIAG_TOKEN (Section 4.8.7): the line shows" \
        "[redacted], and the demo's search for the token finds nothing" ;;
    *"folder not removed by its test")
      echo "no test can assert its own cleanup; the temp count after the run shows the leak" ;;
    *"[demo differs]")
      echo "no test starts the server; the demo's saved output differs under this mutant" ;;
    *) echo "NO REASON YET" ;;
  esac
}
run() {
  local label=$1 mode=${DEMO:-no}
  apply "$@" || return
  execute
  total=$((total + 1))
  local note=""
  [ "$limit" -gt 0 ] && note="$note, 30 s limit"
  [ "$left" -gt 0 ] && { note="$note, LEFT $left by pid"; leaks=$((leaks + 1)); }
  [ "$junk" -gt 0 ] && note="$note, $junk temp left"
  if [ $code -eq 124 ] || [ $code -eq 137 ]; then
    echo "killed (exit $code$note): $label"
  elif [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ]; then
    local c=""; [ "${cancelled:-0}" -gt 0 ] && c=", $cancelled cancelled"
    echo "killed (${failed:-0} failed$c$note): $label"
  else
    survived=$((survived + 1)); names+=("$label")
    if [ "$mode" = demo ] && demo_differs; then
      demo_caught=$((demo_caught + 1)); names[-1]="$label [demo differs]"
      echo "SURVIVED the tests, the demo differs: $label"
    else
      echo "SURVIVED$note: $label"
    fi
  fi
  [ -n "${EXITCHK:-}" ] && exit_check
}

echo '$ bash examples/4.10/probe-lab-a-mutants.sh'
echo "-- baseline: the five files unmutated"
restore; execute
echo "baseline: $(grep -E '^ℹ pass ' $S/out.txt), $(grep -E '^ℹ fail ' $S/out.txt)," \
  "temp entries left $junk, processes left $left"
exit_check

echo "-- diag-config.mts: enabled, port, token"
run "DIAG_ENABLED defaults to true" $CFG '.default(false),' '.default(true),'
run "DIAG_ENABLED reads true as false" $CFG '(v) => v === "true"' '(v) => v !== "true"'
run "DIAG_ENABLED accepts any text" $CFG 'z.enum(["true", "false"])' 'z.string()'
run "DIAG_PORT default 3671" $CFG '.default(3672)' '.default(3671)'
run "DIAG_PORT minimum 1" $CFG 'limit(0, 65_535)' 'limit(1, 65_535)'
run "DIAG_PORT maximum one more" $CFG 'limit(0, 65_535)' 'limit(0, 65_536)'
run "DIAG_PORT maximum one less" $CFG 'limit(0, 65_535)' 'limit(0, 65_534)'
run "token required when disabled too" $CFG '!v.DIAG_ENABLED || ' ''
run "token never required" $CFG \
  '!v.DIAG_ENABLED || (v.DIAG_TOKEN?.length ?? 0) >= MIN_TOKEN_LENGTH' 'true'
run "token length 19 is enough" $CFG 'MIN_TOKEN_LENGTH = 20' 'MIN_TOKEN_LENGTH = 19'
run "token length 21 is needed" $CFG 'MIN_TOKEN_LENGTH = 20' 'MIN_TOKEN_LENGTH = 21'
run "any non-empty token is enough" $CFG \
  '(v.DIAG_TOKEN?.length ?? 0) >= MIN_TOKEN_LENGTH' '(v.DIAG_TOKEN?.length ?? 0) > 0'
run "token error names DIAG_ENABLED" $CFG 'path: ["DIAG_TOKEN"],' 'path: ["DIAG_ENABLED"],'
run "error names are the messages" $CFG 'String(issue.path[0])' 'issue.message'
run "error names dropped" $CFG 'new ConfigError(result.error.issues.map((issue) => String(issue.path[0])))' \
  'new ConfigError([])'
echo "-- diag-config.mts: snapshot settings, result"
run "SNAPSHOT_DIR defaults to the shared temp folder" $CFG \
  'SNAPSHOT_DIR: z.string().min(1).optional(),' \
  'SNAPSHOT_DIR: z.string().min(1).default(path.join(os.tmpdir(), "acme-snapshots")),' \
  $CFG 'import * as z from "zod";' \
  $'import os from "node:os";\nimport path from "node:path";\nimport * as z from "zod";'
run "SNAPSHOT_DIR may be empty" $CFG 'z.string().min(1).optional()' 'z.string().optional()'
run "SNAPSHOT_DIR not required when enabled" $CFG \
  '.refine((v) => v.SNAPSHOT_DIR !== undefined || !v.DIAG_ENABLED, {' '.refine(() => true, {'
run "SNAPSHOT_DIR required when disabled too" $CFG \
  'v.SNAPSHOT_DIR !== undefined || !v.DIAG_ENABLED' 'v.SNAPSHOT_DIR !== undefined'
run "SNAPSHOT_DIR error names DIAG_TOKEN" $CFG 'path: ["SNAPSHOT_DIR"],' 'path: ["DIAG_TOKEN"],'
run "SNAPSHOT_MAX_FILES default 2" $CFG 'limit(1, 20).default(3)' 'limit(1, 20).default(2)'
run "SNAPSHOT_MAX_FILES default 4" $CFG 'limit(1, 20).default(3)' 'limit(1, 20).default(4)'
run "SNAPSHOT_MAX_FILES maximum one more" $CFG 'limit(1, 20)' 'limit(1, 21)'
run "SNAPSHOT_MAX_FILES maximum one less" $CFG 'limit(1, 20)' 'limit(1, 19)'
run "SNAPSHOT_MAX_FILES minimum 0" $CFG 'limit(1, 20)' 'limit(0, 20)'
run "SNAPSHOT_MIN_INTERVAL_MS default 60 s" $CFG '.default(600_000)' '.default(60_000)'
run "SNAPSHOT_MIN_INTERVAL_MS maximum one more" $CFG 'limit(0, 86_400_000)' \
  'limit(0, 86_400_001)'
run "SNAPSHOT_MIN_INTERVAL_MS maximum one less" $CFG 'limit(0, 86_400_000)' \
  'limit(0, 86_399_999)'
run "SNAPSHOT_MIN_INTERVAL_MS minimum 1" $CFG 'limit(0, 86_400_000)' 'limit(1, 86_400_000)'
run "SNAPSHOT_MAX_HEAP_MB default 256" $CFG '.default(512)' '.default(256)'
run "SNAPSHOT_MAX_HEAP_MB maximum one more" $CFG 'limit(1, 16_384)' 'limit(1, 16_385)'
run "SNAPSHOT_MAX_HEAP_MB maximum one less" $CFG 'limit(1, 16_384)' 'limit(1, 16_383)'
run "SNAPSHOT_MAX_HEAP_MB minimum 0" $CFG 'limit(1, 16_384)' 'limit(0, 16_384)'
run "result not frozen" $CFG 'return Object.freeze(result.data);' 'return result.data;'
run "undefined entries not filtered" $CFG \
  'Object.entries(env).filter(([, value]) => value !== undefined)' 'Object.entries(env)'
run "description shows the token" $CFG 'const token = config.DIAG_TOKEN === undefined ? "unset" : "[redacted]";' \
  'const token = config.DIAG_TOKEN ?? "unset";'
run "description says redacted for an unset token" $CFG '? "unset" :' '? "[redacted]" :'
run "description drops the other settings" $CFG '{ ...config, DIAG_TOKEN: token }' \
  '{ DIAG_TOKEN: token }'

echo "-- memory-sampler.mts: the ring and the timer"
run "ring one sample short" $MS 'ring.length > capacity' 'ring.length >= capacity'
run "ring one sample long" $MS 'ring.length > capacity' 'ring.length > capacity + 1'
run "ring evicts the newest" $MS 'ring.shift();' 'ring.pop();'
run "ring never evicts" $MS '    if (ring.length > capacity) ring.shift(); // the oldest leaves' ''
run "no first sample" $MS '  take(); // a first sample now, so the endpoint has an answer at once' ''
EXITCHK=1 run "timer not unref'd" $MS \
  '  timer.unref(); // a sampler must not keep the process alive' ''
EXITCHK=1 run "default timer's unref does nothing" $MS 'unref: () => timer.unref(),' \
  'unref: () => {},'
run "stop() does not cancel" $MS 'stop: () => timer.cancel(),' 'stop: () => {},'
run "default timer's cancel does nothing" $MS 'cancel: () => clearInterval(timer) }' \
  'cancel: () => {} }'
run "interval ignored" $MS 'setTimer(take, intervalMs)' 'setTimer(take, 1000)'
run "latest is the oldest" $MS 'ring.at(-1)' 'ring[0]'
run "samples() hands out the ring itself" $MS 'samples: () => [...ring],' \
  'samples: () => ring,'
echo "-- memory-sampler.mts: readMemory"
run "rss read from the heap total" $MS 'rss: process.memoryUsage.rss(),' \
  'rss: heap.total_heap_size,'
run "heapUsed read from the heap total" $MS 'heapUsed: heap.used_heap_size,' \
  'heapUsed: heap.total_heap_size,'
run "heapTotal read from the used heap" $MS 'heapTotal: heap.total_heap_size,' \
  'heapTotal: heap.used_heap_size,'
run "external is 0" $MS 'external: heap.external_memory,' 'external: 0,'
run "external read from malloced memory" $MS 'external: heap.external_memory,' \
  'external: heap.malloced_memory,'
run "timestamp is 0" $MS 'at: Date.now(),' 'at: 0,'
echo "-- memory-sampler.mts: growth and floorRising"
run "growth per second" $MS '* 60_000)' '* 1_000)'
run "growth per hour" $MS '* 60_000)' '* 3_600_000)'
run "growth sign flipped" $MS 'covariance += (s.at - meanT)' 'covariance -= (s.at - meanT)'
run "growth not rounded" $MS 'Math.round((covariance / variance) * 60_000)' \
  '(covariance / variance) * 60_000'
run "growth needs three samples" $MS 'if (n < 2) return 0;' 'if (n < 3) return 0;'
run "growth with no time passed not handled" $MS \
  'variance === 0 ? 0 : Math.round((covariance / variance) * 60_000)' \
  'Math.round((covariance / variance) * 60_000)'
run "growth of rss, not heapUsed" $MS \
  'const meanY = samples.reduce((sum, s) => sum + s.heapUsed, 0) / n;' \
  'const meanY = samples.reduce((sum, s) => sum + s.rss, 0) / n;' \
  $MS '(s.heapUsed - meanY)' '(s.rss - meanY)'
run "growth last minus first" $MS \
  'return variance === 0 ? 0 : Math.round((covariance / variance) * 60_000);' \
  $'const first = samples[0]; const last = samples[n - 1];\n  if (first === undefined || last === undefined || last.at === first.at) return 0;\n  return Math.round(((last.heapUsed - first.heapUsed) / (last.at - first.at)) * 60_000);'
run "floor may stay level (>=)" $MS 'floor > (floors[i - 1] ?? Infinity)' \
  'floor >= (floors[i - 1] ?? Infinity)'
run "floor must fall (<)" $MS 'floor > (floors[i - 1] ?? Infinity)' \
  'floor < (floors[i - 1] ?? Infinity)'
run "floor taken as the maximum" $MS 'Math.min(...used.slice(' 'Math.max(...used.slice('
run "one window is enough" $MS 'windows < 2 ||' 'windows < 1 ||'
run "a window of one sample is enough" $MS 'size < 2' 'size < 1'
run "a window needs three samples" $MS 'size < 2' 'size < 3'
run "newest samples dropped, not the oldest" $MS \
  'samples.slice(samples.length - windows * size)' 'samples.slice(0, windows * size)'
run "first step not compared" $MS 'i === 0 || floor >' 'i <= 1 || floor >'
run "floorRising reads external" $MS 'rising(samples, windows, "heapUsed")' \
  'rising(samples, windows, "external")'
run "externalRising reads heapUsed" $MS 'rising(samples, windows, "external")' \
  'rising(samples, windows, "heapUsed")'
run "externalRising always false" $MS 'rising(samples, windows, "external")' 'false'
run "externalRising always true" $MS 'rising(samples, windows, "external")' 'true'

echo "-- snapshot-trigger.mts: the rate limit and the heap guard"
run "interval boundary refused (<=)" $ST 'at - lastAt < minIntervalMs' \
  'at - lastAt <= minIntervalMs'
run "interval one millisecond more" $ST 'at - lastAt < minIntervalMs' \
  'at - lastAt < minIntervalMs + 1'
run "interval one millisecond less" $ST 'at - lastAt < minIntervalMs' \
  'at - lastAt < minIntervalMs - 1'
run "rate limit removed" $ST 'if (lastAt !== undefined && at - lastAt < minIntervalMs) {' \
  'if (false) {'
run "rate limit never remembered" $ST '      lastAt = at;' ''
run "rate limit recorded before the write" $ST '      lastAt = at;' '' \
  $ST '      write(file); // synchronous: the loop waits for it' \
  $'      lastAt = at;\n      write(file);'
run "too-soon reason says heap" $ST 'return { ok: false, reason: "too-soon" };' \
  'return { ok: false, reason: "heap-too-large" };'
run "heap reason says too-soon" $ST 'return { ok: false, reason: "heap-too-large" };' \
  'return { ok: false, reason: "too-soon" };'
run "heap guard at >=" $ST 'heapUsed() > maxHeapBytes' 'heapUsed() >= maxHeapBytes'
run "heap guard one byte more" $ST 'heapUsed() > maxHeapBytes' \
  'heapUsed() > maxHeapBytes + 1'
run "heap guard removed" $ST \
  'if (heapUsed() > maxHeapBytes) return { ok: false, reason: "heap-too-large" };' ''
run "heap refusal starts the interval" $ST \
  'if (heapUsed() > maxHeapBytes) return { ok: false, reason: "heap-too-large" };' \
  $'if (heapUsed() > maxHeapBytes) {\n        lastAt = at;\n        return { ok: false, reason: "heap-too-large" };\n      }'
run "heap checked after the folder is made" $ST \
  'if (heapUsed() > maxHeapBytes) return { ok: false, reason: "heap-too-large" };' '' \
  $ST '      chmodSync(dir, 0o700); // also a folder that already existed' \
  $'      chmodSync(dir, 0o700);\n      if (heapUsed() > maxHeapBytes) return { ok: false, reason: "heap-too-large" };'
echo "-- snapshot-trigger.mts: modes, the file name, rotation"
run "mkdir mode 755" $ST 'mode: 0o700 });' 'mode: 0o755 });'
run "folder chmod removed" $ST \
  '      chmodSync(dir, 0o700); // also a folder that already existed' ''
run "folder chmod 755" $ST 'chmodSync(dir, 0o700)' 'chmodSync(dir, 0o755)'
run "folder chmod 750" $ST 'chmodSync(dir, 0o700)' 'chmodSync(dir, 0o750)'
run "folder mkdir and chmod both 755" $ST 'mode: 0o700 });' 'mode: 0o755 });' \
  $ST 'chmodSync(dir, 0o700)' 'chmodSync(dir, 0o755)'
run "file chmod removed" $ST '      chmodSync(file, 0o600);' ''
run "file mode 644" $ST 'chmodSync(file, 0o600)' 'chmodSync(file, 0o644)'
run "file mode 640" $ST 'chmodSync(file, 0o600)' 'chmodSync(file, 0o640)'
run "file mode 700" $ST 'chmodSync(file, 0o600)' 'chmodSync(file, 0o700)'
run "file name with another extension" $ST 'heap-${at}.heapsnapshot' 'heap-${at}.json'
run "file name from the next millisecond" $ST 'heap-${at}.heapsnapshot' \
  'heap-${at + 1}.heapsnapshot'
run "file name with another prefix" $ST 'heap-${at}.heapsnapshot' 'snap-${at}.heapsnapshot'
run "file written outside the folder" $ST 'path.join(dir, `heap-${at}.heapsnapshot`)' \
  'path.join(dir, "..", `heap-${at}.heapsnapshot`)'
run "file name from a request parameter" $ST 'trigger(): TriggerResult {' \
  'trigger(name: string = String(now())): TriggerResult {' \
  $ST 'heap-${at}.heapsnapshot' 'heap-${name}.heapsnapshot' \
  $DS 'export const DIAG_HOST = "127.0.0.1";' \
  $'export const DIAG_HOST = "127.0.0.1";\nlet lastUrl = "";' \
  $DS 'const method = req.method ?? "GET";' \
  $'const method = req.method ?? "GET";\n      lastUrl = req.url ?? "";' \
  $DS 'const result = trigger.trigger();' \
  'const result = trigger.trigger(new URL(lastUrl, "http://x").searchParams.get("name") ?? "");'
run "rotation removed" $ST 'rmSync(path.join(dir, old));' 'void old;'
run "retention keeps one file more" $ST 'kept.length - maxFiles))' 'kept.length - maxFiles - 1))'
run "retention keeps one file fewer" $ST 'kept.length - maxFiles))' 'kept.length - maxFiles + 1))'
run "retention without the floor at 0" $ST 'Math.max(0, kept.length - maxFiles)' \
  'kept.length - maxFiles'
run "oldest chosen by text" $ST \
  '.sort((a, b) => Number(NAME.exec(a)?.[1]) - Number(NAME.exec(b)?.[1]));' '.sort();'
run "newest removed first" $ST 'Number(NAME.exec(a)?.[1]) - Number(NAME.exec(b)?.[1])' \
  'Number(NAME.exec(b)?.[1]) - Number(NAME.exec(a)?.[1])'
run "name pattern not anchored" $ST 'const NAME = /^heap-(\d+)\.heapsnapshot$/;' \
  'const NAME = /heap-(\d+)\.heapsnapshot/;'
run "every file in the folder counts as a snapshot" $ST \
  'NAME.test(name) ? [name] : []' '[name]'
run "the snapshot is not written" $ST '      write(file); // synchronous: the loop waits for it' ''
run "default writer writes nothing" $ST 'write = writeHeapSnapshot,' 'write = () => {},'
run "default heapUsed is 0" $ST 'heapUsed = () => getHeapStatistics().used_heap_size,' \
  'heapUsed = () => 0,'
run "default heapUsed is the heap total" $ST 'getHeapStatistics().used_heap_size' \
  'getHeapStatistics().total_heap_size'
run "default clock is 0" $ST 'now = Date.now,' 'now = () => 0,'
run "default clock is performance.now" $ST 'now = Date.now,' \
  'now = () => Math.round(performance.now()),'
run "result names the folder, not the file" $ST 'return { ok: true, file };' \
  'return { ok: true, file: dir };'

echo "-- diag-server.mts: the token"
run "token compared with ===" $DS 'return timingSafeEqual(digest(given), digest(expected));' \
  'return given === expected;'
run "token compared with startsWith" $DS \
  'return timingSafeEqual(digest(given), digest(expected));' \
  'return given.startsWith(expected);'
run "token: a prefix of it is accepted" $DS \
  'return timingSafeEqual(digest(given), digest(expected));' \
  'return expected.startsWith(given);'
run "token: only the length compared" $DS \
  'return timingSafeEqual(digest(given), digest(expected));' \
  'return given.length === expected.length;'
run "token: raw buffers compared" $DS 'timingSafeEqual(digest(given), digest(expected))' \
  'timingSafeEqual(Buffer.from(given), Buffer.from(expected))'
run "token: digest of the first 8 characters" $DS '.update(text)' '.update(text.slice(0, 8))'
run "token: md5 digests" $DS 'createHash("sha256")' 'createHash("md5")'
run "401 branch removed" $DS \
  'result = allowed ? route(method, pathname) : answer(401, "UNAUTHORIZED");' \
  'result = route(method, pathname);'
run "401 is 403" $DS 'answer(401, "UNAUTHORIZED")' 'answer(403, "UNAUTHORIZED")'
run "no www-authenticate header" $DS \
  'if (result.status === 401) headers["www-authenticate"] = "Bearer";' ''
run "www-authenticate with a realm" $DS 'headers["www-authenticate"] = "Bearer";' \
  'headers["www-authenticate"] = "Bearer realm=\"diag\"";'
run "token also accepted from the query string (?token=)" $DS \
  '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  '/^Bearer /i.test(header) ? header.slice(7) : (new URL(req.url ?? "", "http://x").searchParams.get("token") ?? "")'
run "token also accepted from x-api-key" $DS \
  '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  '/^Bearer /i.test(header) ? header.slice(7) : String(req.headers["x-api-key"] ?? "")'
run "scheme not checked" $DS '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  'header.slice(7)'
run "scheme compared with case" $DS '/^Bearer /i.test(header)' '/^Bearer /.test(header)'
run "empty token accepted by the factory" $DS \
  '  if (token === "") throw new TypeError("a diagnostics token is required");' ''
echo "-- diag-server.mts: routes and answers"
run "loop route serves the latest sample" $DS 'body: loop.report() }' \
  'body: sampler.latest() }'
run "memory: no sample reads as undefined" $DS 'latest: sampler.latest() ?? null,' \
  'latest: sampler.latest(),'
run "memory: sample count one too many" $DS 'samples: samples.length,' \
  'samples: samples.length + 1,'
run "memory: heap limit from the heap total" $DS 'getHeapStatistics().heap_size_limit' \
  'getHeapStatistics().total_heap_size'
run "memory: growth always 0" $DS 'growthBytesPerMinute: growth(samples),' \
  'growthBytesPerMinute: 0,'
run "memory: externalRising missing" $DS \
  '          externalRising: externalRising(samples, FLOOR_WINDOWS), // Buffers (4.10.13)' ''
run "memory: externalRising always false" $DS \
  'externalRising: externalRising(samples, FLOOR_WINDOWS),' 'externalRising: false,'
run "memory: externalRising from the floor" $DS \
  'externalRising: externalRising(samples, FLOOR_WINDOWS),' \
  'externalRising: floorRising(samples, FLOOR_WINDOWS),'
run "memory: floorRising always true" $DS 'floorRising: floorRising(samples, FLOOR_WINDOWS),' \
  'floorRising: true,'
run "memory: two windows, not three" $DS 'FLOOR_WINDOWS = 3' 'FLOOR_WINDOWS = 2'
run "memory: six windows" $DS 'FLOOR_WINDOWS = 3' 'FLOOR_WINDOWS = 6'
run "memory and loop accept POST" $DS '      if (method !== "GET") return notAllowed("GET");' ''
run "405 on memory allows POST" $DS 'notAllowed("GET")' 'notAllowed("POST")'
run "405 on the snapshot allows GET" $DS 'notAllowed("POST")' 'notAllowed("GET")'
run "snapshot accepts GET" $DS '      if (method !== "POST") return notAllowed("POST");' ''
run "snapshot created is 200" $DS 'status: 201,' 'status: 200,'
run "snapshot answers with the full path" $DS 'path.basename(result.file)' 'result.file'
run "429 and 503 swapped" $DS 'result.reason === "too-soon" ? 429 : 503' \
  'result.reason === "too-soon" ? 503 : 429'
run "every refusal is 429" $DS '? 429 : 503' '? 429 : 429'
run "refusal reason hidden" $DS 'answer(result.reason === "too-soon" ? 429 : 503, result.reason)' \
  'answer(result.reason === "too-soon" ? 429 : 503, "refused")'
run "unknown path is 200" $DS 'return answer(404, "NOT_FOUND");' 'return answer(200, "NOT_FOUND");'
run "query string kept in the path" $DS '(req.url ?? "").split("?")[0] ?? ""' \
  '(req.url ?? "")'
run "content type text/plain" $DS '"content-type": "application/json"' \
  '"content-type": "text/plain"'
echo "-- diag-server.mts: request id, log, errors, bind address"
run "request id taken from the caller" $DS \
  'const requestId = randomUUID(); // never taken from the caller' \
  'const requestId = String(req.headers["x-request-id"] ?? randomUUID());'
run "no x-request-id header" $DS 'res.setHeader("x-request-id", requestId);' ''
run "no request context" $DS 'withContext({ requestId, tenantId: "diag" }, () => {' \
  '[0].forEach(() => {'
run "log names the path, not the route" $DS 'route: known,' 'route: pathname,'
run "route set lacks the snapshot route" $DS \
  'new Set(["/debug/memory", "/debug/loop", "/debug/heapsnapshot"])' \
  'new Set(["/debug/memory", "/debug/loop"])'
run "access line at debug level" $DS 'logger.info("diag access"' 'logger.debug("diag access"'
run "access line without the method" $DS '{ method, route: known,' '{ route: known,'
run "token logged under its own name (the logger redacts it)" $DS \
  '{ method, route: known, status: result.status }' \
  '{ method, route: known, status: result.status, token: given }'
run "authorization header logged whole (the logger redacts it)" $DS \
  '{ method, route: known, status: result.status }' \
  '{ method, route: known, status: result.status, headers: req.headers }'
run "token logged under an innocent name" $DS \
  '{ method, route: known, status: result.status }' \
  '{ method, route: known, status: result.status, who: given }'
run "the given token logged under a plain key" $DS \
  '{ method, route: known, status: result.status }' \
  '{ method, route: known, status: result.status, note: header }'
run "error log carries the Authorization header" $DS \
  '        logger.error("diag failed", { error });' \
  '        logger.error("diag failed", { error, header });'
run "error log carries the URL" $DS '        logger.error("diag failed", { error });' \
  '        logger.error("diag failed", { error, url: req.url });'
run "access-control-allow-origin * on every answer" $DS \
  'const headers: Record<string, string> = { "content-type": "application/json" };' \
  'const headers: Record<string, string> = { "content-type": "application/json", "access-control-allow-origin": "*" };'
run "error not logged" $DS '        logger.error("diag failed", { error });' ''
run "error detail sent to the caller" $DS 'result = answer(500, "INTERNAL");' \
  'result = { status: 500, body: { error: String(error) } };'
run "error rethrown" $DS 'result = answer(500, "INTERNAL");' 'throw error;'
run "bind 0.0.0.0" $DS 'DIAG_HOST = "127.0.0.1"' 'DIAG_HOST = "0.0.0.0"'
run "bind ::" $DS 'DIAG_HOST = "127.0.0.1"' 'DIAG_HOST = "::"'
run "bind localhost" $DS 'DIAG_HOST = "127.0.0.1"' 'DIAG_HOST = "localhost"'
DEMO=demo run "port ignored, a free one used" $DS 'listen(server, port, DIAG_HOST)' \
  'listen(server, 0, DIAG_HOST)'

echo "-- bin/serve-diag.mts: the configuration check"
run "configuration read after the order server starts" $SD \
  $'await startWorker(process.env);\n\nconst { DIAG_TOKEN' 'const { DIAG_TOKEN' \
  $SD 'let diag: DiagConfig;' $'await startWorker(process.env);\nlet diag: DiagConfig;'
run "exit code 1" $SD 'process.exit(EXIT_CONFIG);' 'process.exit(1);'
run "message on stdout" $SD 'writeSync(2,' 'writeSync(1,'
run "whole error printed" $SD '`${error.message}\n`' '`${String(error)}\n`'
run "any error treated as a configuration error" $SD \
  '  if (!(error instanceof ConfigError)) throw error;' ''
echo "-- bin/serve-diag.mts: the wiring (tests, then the demo)"
DEMO=demo run "endpoint started although not enabled" $SD \
  'if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {' \
  'if (token !== undefined && dir !== undefined) {'
DEMO=demo run "order server not started" $SD \
  $'await startWorker(process.env);\n\nconst { DIAG_TOKEN' 'const { DIAG_TOKEN'
DEMO=demo run "wrong port passed" $SD '    diag.DIAG_PORT,' '    3672,'
DEMO=demo run "wrong token passed" $SD '      token,' '      token: "x".repeat(20),'
DEMO=demo run "snapshot folder not passed" $SD '        dir,' \
  '        dir: "snapshots",'
DEMO=demo run "snapshot interval not passed" $SD 'minIntervalMs: diag.SNAPSHOT_MIN_INTERVAL_MS,' \
  'minIntervalMs: 0,'
DEMO=demo run "snapshot file limit not passed" $SD 'maxFiles: diag.SNAPSHOT_MAX_FILES,' \
  'maxFiles: 1,'
DEMO=demo run "snapshot heap limit in bytes, not megabytes" $SD \
  'maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB * 1_048_576,' \
  'maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB,'
DEMO=demo run "loop probe replaced by a constant" $SD 'loop: startLoopProbe(),' \
  'loop: { report: () => ({ windowMs: 0, utilization: 0, samples: 0, delayMeanMs: 0, delayP99Ms: 0, delayMaxMs: 0 }) },'
DEMO=demo run "sampler replaced by an empty one" $SD \
  'sampler: createMemorySampler({ intervalMs: 5_000, capacity: 120 }),' \
  'sampler: createMemorySampler({ intervalMs: 5_000, capacity: 0 }),'
DEMO=demo run "sampler interval 5 ms" $SD 'intervalMs: 5_000, capacity: 120' \
  'intervalMs: 5, capacity: 120'
DEMO=demo run "log line without the configuration" $SD \
  'log.info("diagnostics listening", { port, config: describeDiagConfig(diag) });' \
  'log.info("diagnostics listening", { port });'
DEMO=demo run "log line shows the token" $SD 'config: describeDiagConfig(diag)' \
  'config: { ...diag, DIAG_TOKEN: diag.DIAG_TOKEN }'
run "endpoint started without a token check in the launcher" $SD \
  'if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {' \
  'if (diag.DIAG_ENABLED && dir !== undefined) {'
run "endpoint started without a folder check in the launcher" $SD \
  'if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {' \
  'if (diag.DIAG_ENABLED && token !== undefined) {'

echo "-- hangs: what t.after(), unref() and a spawn timeout are for"
LIMIT=40 run "server never closed (cleanup removed)" $TD \
  $'    server.closeAllConnections();\n    server.close();\n' ''
run "timer not unref'd, cleanup kept (the test fails, no hang)" $MS \
  '  timer.unref(); // a sampler must not keep the process alive' ''
LIMIT=40 run "timer not unref'd, cleanup removed" $MS \
  '  timer.unref(); // a sampler must not keep the process alive' '' \
  $TM '  t.after(() => sampler.stop()); // an assertion below may fail before stop()' '' \
  $TM $'  sampler.stop();\n  const count' $'  const count'
run "serve-diag alive after the error, spawn timeout kept" $SD \
  'process.exit(EXIT_CONFIG);' 'await new Promise(() => setInterval(() => {}, 1000));'
LIMIT=40 run "serve-diag alive after the error, no spawn timeout" $SD \
  'process.exit(EXIT_CONFIG);' 'await new Promise(() => setInterval(() => {}, 1000));' \
  $TS '    timeout: 10_000,' ''
run "snapshot folder not removed by its test" $TT \
  '  t.after(() => rmSync(root, { recursive: true, force: true }));' ''
run "diag-server folder not removed by its test" $TD \
  '  t.after(() => rmSync(dir, { recursive: true, force: true })); // even if start fails' ''
run "serve-diag folder not removed by its test" $TS \
  '  t.after(() => rm(cwd, { recursive: true, force: true }));' ''
LIMIT=40 run "serve-diag child never killed (cleanup removed)" $TS \
  '    child.kill("SIGKILL"); // by pid, our own child; the folder is removed by scratch()' \
  '    void child;'

restore
echo "mutants: $total, killed by the tests: $((total - survived)), survived the tests: $survived"
echo "of the survivors, caught only by the demo: $demo_caught"
echo "runs that left a process behind (killed by pid): $leaks"
for n in "${names[@]}"; do
  echo "  survivor: ${n}"
  reason "${n}" | fold -s -w 80 | sed 's/^/      /'
done
ok=yes
for f in $FILES; do cmp -s $BK/$f $A/$f || ok=no; done
echo "after restore: the ten files of the scratch copy equal their originals: $ok"
echo "lab files in the repository unchanged: $([ "$LAB0" = "$(lab_hash)" ] && echo yes || echo NO)"
echo "git status and diff of acme-orders unchanged: \
$([ "$TREE0" = "$(tree_hash)" ] && echo yes || echo NO)"
echo "processes left now: $(leftover)"
echo "snapshot files left in the scratch copy: $(find $S -name '*.heapsnapshot' | wc -l)"
