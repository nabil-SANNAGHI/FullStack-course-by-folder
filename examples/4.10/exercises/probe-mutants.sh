#!/usr/bin/env bash
# file: examples/4.10/exercises/probe-mutants.sh
# Usage (repository root): bash examples/4.10/exercises/probe-mutants.sh
# Section 4.10.14: one deliberate bug at a time in a solution, applied in a SCRATCH COPY
# (a temp folder holding copies of exercises/ and solutions/); its check must fail,
# or the mutant is a survivor (the check is too weak). Every check runs under timeout 60
# (exit 124 = it hung); after every mutant the processes whose command line holds the
# scratch folder are listed, killed by pid and counted. Never run two copies at once.
# The last lines show that the real tree is unchanged (git status and diff hashes).
repo=$(cd "$(dirname "$0")/../../.." && pwd)
cd "$repo" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
mkdir -p "$S/examples/4.10"
cp -r examples/4.10/exercises examples/4.10/solutions "$S/examples/4.10/"
tree_hash() { (cd "$repo" && { git status --porcelain; git diff; \
  find examples/4.10/exercises examples/4.10/solutions -type f | sort | xargs md5sum; \
  } | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
SOL=$S/examples/4.10/solutions
declare -A FILE=(
  [growth]=$SOL/ex-growth/growth.mts [top]=$SOL/ex-top/top.mts
  [folded]=$SOL/ex-folded/folded.mts [guard]=$SOL/ex-guard/guard.mts
  [fix]=$SOL/ex-fix/cache.mts [leakcheck]=$SOL/ex-fix/leak-check.mts
  [timing]=$SOL/ex-timing/diag-copy.mts
)
declare -A CHECK=([growth]=growth [top]=top [folded]=folded [guard]=guard
  [fix]=fix [leakcheck]=fix [timing]=timing)
BK=$S/original
mkdir -p "$BK"
for k in "${!FILE[@]}"; do cp "${FILE[$k]}" "$BK/$k"; done
restore() { for k in "${!FILE[@]}"; do cp "$BK/$k" "${FILE[$k]}"; done; }

mutate() { # file, old text, new text: fail loudly when the old text is not there once
  python3 - "$1" "$2" "$3" <<'PY'
import sys
path, old, new = sys.argv[1:4]
text = open(path).read()
if text.count(old) != 1:
    sys.exit(f"pattern not found exactly once: {old!r}")
open(path, "w").write(text.replace(old, new))
PY
}
total=0; killed=0; hung=0; leftover=0; survivors=()
declare -A ran=() dead=()
run() { # file key, label, old, new
  local key=$1 label=$2 ex=${CHECK[$1]}
  restore
  mutate "${FILE[$key]}" "$3" "$4" || { echo "BROKEN MUTANT: $label"; return; }
  (cd "$S" && SOLUTION=1 timeout 60 node \
    "examples/4.10/exercises/ex-$ex/check-$ex.mjs" > "$S/out.txt" 2>&1)
  local code=$? alive
  alive=$(pgrep -f "$S/examples" || true)
  for p in $alive; do kill "$p" 2> /dev/null; leftover=$((leftover + 1)); done
  total=$((total + 1))
  ran[$ex]=$(( ${ran[$ex]:-0} + 1 ))
  if [ $code != 0 ]; then
    killed=$((killed + 1)); dead[$ex]=$(( ${dead[$ex]:-0} + 1 ))
    [ $code = 124 ] && hung=$((hung + 1))
    echo "KILLED   [$key] $label (exit $code)"
  else
    survivors+=("[$key] $label")
    echo "SURVIVED [$key] $label (exit $code)"
  fi
}

echo '$ bash examples/4.10/exercises/probe-mutants.sh'
# ex-growth
run growth "no short-input guard" 'if (n < 2) return 0;' ''
run growth "guard needs 3 samples" 'if (n < 2) return 0;' 'if (n < 3) return 0;'
run growth "mean of time over n - 1" 'sum + s.at, 0) / n' 'sum + s.at, 0) / (n - 1)'
run growth "mean of heap over n - 1" 'sum + s.heapUsed, 0) / n' \
  'sum + s.heapUsed, 0) / (n - 1)'
run growth "heap plus mean" '(s.heapUsed - meanY);' '(s.heapUsed + meanY);'
run growth "time not centred" 'covariance += (s.at - meanT) *' 'covariance += (s.at) *'
run growth "variance to the power 1" '(s.at - meanT) ** 2' '(s.at - meanT) ** 1'
run growth "variance of the heap" 'variance += (s.at - meanT) ** 2;' \
  'variance += (s.heapUsed - meanY) ** 2;'
run growth "equal times not caught" 'variance === 0 ? 0' 'variance < 0 ? 0'
run growth "per second, not minute" '* 60_000)' '* 1_000)'
run growth "rounded down" 'Math.round(' 'Math.floor('
run growth "rounded up" 'Math.round(' 'Math.ceil('
run growth "not rounded" 'Math.round((covariance / variance) * 60_000)' \
  '(covariance / variance) * 60_000'
# ex-top
run top "shallow size as the key" 'b.retained - a.retained' 'b.shallow - a.shallow'
run top "smallest first" 'b.retained - a.retained' 'a.retained - b.retained'
run top "no tie-break" ' || byName(a, b)' ''
run top "names in reverse" 'a.name < b.name ? -1 : a.name > b.name ? 1 : 0' \
  'a.name < b.name ? 1 : a.name > b.name ? -1 : 0'
run top "unstable name compare" 'a.name < b.name ? -1 : a.name > b.name ? 1 : 0' \
  'a.name <= b.name ? -1 : 1'
run top "sorted in place" '[...summary]' 'summary'
run top "n plus one rows" '.slice(0, n)' '.slice(0, n + 1)'
run top "the first row skipped" '.slice(0, n)' '.slice(1, n)'
run top "all rows" '.slice(0, n)' ''
run top "at least one row" '.slice(0, n)' '.slice(0, Math.max(n, 1))'
# ex-folded
run folded "gap before the sample" 'profile.timeDeltas[i + 1] ?? 0' \
  'profile.timeDeltas[i] ?? 0'
run folded "gap two after" \
  'profile.timeDeltas[i + 1] ?? 0' 'profile.timeDeltas[i + 2] ?? 0'
run folded "last sample charged 1" '(profile.timeDeltas[i + 1] ?? 0)' \
  '(profile.timeDeltas[i + 1] ?? 1)'
run folded "samples not summed" '(self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0)' \
  '(profile.timeDeltas[i + 1] ?? 0)'
run folded "anonymous left empty" ' || "(anonymous)"' ''
run folded "root kept in the path" 'name === "(root)" ? path : [...path, name]' \
  '[...path, name]'
run folded "zero-time paths printed" 'weight > 0 && here.length > 0' \
  'weight >= 0 && here.length > 0'
run folded "empty path printed" 'weight > 0 && here.length > 0' 'weight > 0'
run folded "same path not summed" '(lines.get(stack) ?? 0) + weight' 'weight'
run folded "not sorted" '.sort(([a], [b]) => (a < b ? -1 : 1))' ''
run folded "sorted backwards" '(a < b ? -1 : 1)' '(a < b ? 1 : -1)'
run folded "empty profile not handled" 'if (root !== undefined) walk(root.id, []);' \
  'walk((root as Node).id, []);'
run folded "unknown child id not skipped" 'if (node === undefined) return;' ''
run folded "leaf without children" 'node.children ?? []' '(node.children as number[])'
# ex-guard
run guard "work made for each call" 'work(i);' 'makeWork()(i);'
run guard "index from 1" 'let i = 0;' 'let i = 1;'
run guard "one call too many" 'i < options.calls' 'i <= options.calls'
run guard "bound exclusive" 'live <= options.maxLive' 'live < options.maxLive'
run guard "always ok" 'ok: live <= options.maxLive' 'ok: true'
run guard "counts Object" 'queryObjects(options.cls,' 'queryObjects(Object,'
run guard "count format left out" 'queryObjects(options.cls, { format: "count" })' \
  'queryObjects(options.cls)'
run guard "live off by one" '{ format: "count" });' '{ format: "count" }) + 1;'
# ex-fix: the cache
run fix "timer not cleared" $'      clearInterval(timer);\n' ''
run fix "listener not removed" $'      bus.off("flush", onFlush);\n' ''
run fix "entries kept" $'      entries.clear();\n    },' $'    },'
run fix "off with another function" \
  'bus.off("flush", onFlush)' 'bus.off("flush", () => {})'
run fix "timer unref'd, not cleared" 'clearInterval(timer);' 'timer.unref();'
run fix "listener once" 'bus.on("flush", onFlush)' 'bus.once("flush", onFlush)'
run fix "wrong event name" 'bus.on("flush", onFlush)' 'bus.on("flus", onFlush)'
run fix "flush removes one key" 'const onFlush = (): void => entries.clear();' \
  'const onFlush = (): void => void entries.delete("a");'
run fix "sweep keeps equal time" \
  'entry.expires <= Date.now()' 'entry.expires < Date.now()'
run fix "sweep removes the fresh" \
  'entry.expires <= Date.now()' 'entry.expires > Date.now()'
run fix "sweep removes all" 'entry.expires <= Date.now()' 'true'
run fix "no expiry time" 'expires: Date.now() + ttlMs' 'expires: Date.now()'
run fix "expiry ten times later" 'expires: Date.now() + ttlMs' \
  'expires: Date.now() + ttlMs * 10'
run fix "sweep 100 times rarer" \
  'setInterval(sweep, ttlMs)' 'setInterval(sweep, ttlMs * 100)'
run fix "sweep every millisecond" 'setInterval(sweep, ttlMs)' 'setInterval(sweep, 1)'
run fix "get adds a value" 'get: (key) => entries.get(key)?.value' \
  'get: (key) => entries.get(key)?.value ?? "x"'
# ex-fix: the test of the leak
run leakcheck "no caches made" 'i < 50' 'i < 0'
run leakcheck "close not called" 'create(bus, 60_000).close();' 'create(bus, 60_000);'
run leakcheck "two listeners needed" \
  'listenerCount("flush") > 0' 'listenerCount("flush") > 1'
run leakcheck "fifty listeners needed" 'listenerCount("flush") > 0' \
  'listenerCount("flush") > 50'
run leakcheck "wrong event name" 'listenerCount("flush")' 'listenerCount("flus")'
run leakcheck "timer count may not change" 'timers() > before' 'timers() >= before'
run leakcheck "two timers needed" 'timers() > before' 'timers() > before + 1'
run leakcheck "both must leak" '> 0 || timers()' '> 0 && timers()'
run leakcheck "immediates counted" '"Timeout"' '"Immediate"'
run leakcheck "timer baseline 50 too high" \
  'const before = timers();' 'const before = timers() + 50;'
# ex-timing
run timing "nanoseconds divided by 1e3" 'ns / 1e6' 'ns / 1e3'
run timing "seconds recorded" '* 1e6))' '* 1))'
run timing "microseconds recorded" '* 1e6))' '* 1e3))'
run timing "floor of 0 allowed" 'Math.max(1, ' 'Math.max(0, '
run timing "not rounded" 'Math.max(1, Math.round((performance.now() - from) * 1e6))' \
  'Math.max(1, (performance.now() - from) * 1e6)'
run timing "only /debug/t skipped" '.startsWith("/debug/")' '.startsWith("/debug/t")'
run timing "nothing skipped" '.startsWith("/debug/")' '.startsWith("/nothing/")'
run timing "finish without start recorded" 'if (from !== undefined)' 'if (true)'
run timing "request.start not unsubscribed" \
  $'      unsubscribe("http.server.request.start", onStart);\n' ''
run timing "response.finish not unsubscribed" \
  $'      unsubscribe("http.server.response.finish", onFinish);\n' ''
run timing "no finish subscriber" \
  $'\n  subscribe("http.server.response.finish", onFinish);' ''
run timing "count plus one" 'count: histogram.count,' 'count: histogram.count + 1,'
run timing "p50 is the 5th percentile" 'percentile(50)' 'percentile(5)'
run timing "p99 is the median" 'percentile(99)' 'percentile(50)'
run timing "p99 is the maximum" 'ms(histogram.percentile(99))' 'ms(histogram.max)'
run timing "p99 is the 100th percentile" 'percentile(99)' 'percentile(100)'
run timing "max is the minimum" 'ms(histogram.max)' 'ms(histogram.min)'
run timing "guard removed" 'if (!sameToken(given, options.token)) {' 'if (false) {'
run timing "token compared with ===" 'timingSafeEqual(digest(given), digest(expected))' \
  'given === expected'
run timing "=== written, the call left in a comment" \
  'return timingSafeEqual(digest(given), digest(expected));' \
  'return given === expected; // timingSafeEqual(digest(given), digest(expected))'
run timing "token also accepted from the query string" \
  '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  '/^Bearer /i.test(header) ? header.slice(7) : new URL(req.url ?? "", "http://x").searchParams.get("token") ?? ""'
run timing "scheme case-sensitive" '/^Bearer /i' '/^Bearer /'
run timing "bare token accepted" '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  '/^Bearer /i.test(header) ? header.slice(7) : header'
run timing "any scheme accepted" '/^Bearer /i.test(header) ? header.slice(7) : ""' \
  'header.slice(7)'
run timing "no www-authenticate" \
  'if (status === 401) headers["www-authenticate"] = "Bearer";' ''
run timing "POST served" 'if (req.method !== "GET") {' 'if (false) {'
run timing "GET refused" 'if (req.method !== "GET") {' 'if (req.method === "GET") {'
run timing "405 as 404" 'return send(res, 405,' 'return send(res, 404,'
run timing "no allow header" '{ error: { code: "METHOD" } }, "GET")' \
  '{ error: { code: "METHOD" } })'
run timing "empty answer" 'send(res, 200, options.timing.summary())' 'send(res, 200, {})'
run timing "query string kept in the path" 'const path = (req.url ?? "").split("?")[0];' \
  'const path = req.url ?? "";'
run timing "unknown route 200" 'send(res, 404, { error: { code: "NOT_FOUND" } });' \
  'send(res, 200, {});'
restore
same=true
for k in "${!FILE[@]}"; do cmp -s "$BK/$k" "${FILE[$k]}" || same=false; done
reason() { # a survivor's true reason (written after reading the first runs)
  case "$1" in
    *"no short-input guard")
      echo "  equivalent: fewer than 2 samples give variance 0, and the next"
      echo "  line already returns 0 for variance 0" ;;
    *"mean of heap over n - 1"|*"heap plus mean")
      echo "  equivalent: the time deviations sum to 0, so a constant added to"
      echo "  every heap value cancels (algebra, not a proof run)" ;;
    *"count format left out")
      echo "  equivalent here: with no format queryObjects returns the count"
      echo "  (the proof line below prints its type)" ;;
    *) echo "  NO REASON YET" ;;
  esac
}
echo "mutants: $total run, $killed killed, $((total - killed)) survived, $hung hung"
for ex in growth top folded guard fix timing; do
  echo "  ex-$ex: ${dead[$ex]:-0} of ${ran[$ex]:-0} mutants killed"
done
$same && echo "after restore: the solution files in the scratch copy equal the originals"
echo "processes left by the mutants (killed by pid): $leftover"
echo "scratch temp files: $(find "$S" -name '*.heapsnapshot' | wc -l) heapsnapshots"
TREE1=$(tree_hash)
[ "$TREE0" = "$TREE1" ] && echo "real tree unchanged: git status, git diff, file hashes"
echo "git diff of acme-orders, course, book:" \
  "$(git diff --stat -- acme-orders course book | wc -l) lines"
echo "processes of the probe left: $(pgrep -fc "$S/examples")"
for s in "${survivors[@]}"; do
  echo "survivor $s"
  reason "$s"
done
echo "proof, queryObjects without a format: $(node \
  --disable-warning=ExperimentalWarning -e \
  'class A {}; const r = require("node:v8").queryObjects(A); console.log(typeof r, r)')"
