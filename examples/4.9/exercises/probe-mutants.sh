#!/usr/bin/env bash
# file: examples/4.9/exercises/probe-mutants.sh
# Usage (repository root): bash examples/4.9/exercises/probe-mutants.sh
# Section 4.9.14: one deliberate bug at a time in a solution; its check must fail (a
# mutant that passes is a SURVIVOR: the check is too weak). The solution files are
# copied aside and restored on exit; every check runs under timeout 60 with SOLUTION=1.
# The last line counts children left alive (strict patterns).
cd "$(dirname "$0")/../../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=examples/4.9/solutions
E=examples/4.9/exercises
BK=$(mktemp -d)
declare -A FILE=(
  [exec]=$S/ex-exec/exec-bounded.mts [ipc]=$S/ex-ipc/diff-ipc.mts
  [arg]=$S/ex-arg/safe-arg.mts [kill]=$S/ex-kill/kill-tree.mts
  [budget]=$S/ex-budget/slot-policy.mts [load]=$S/ex-load/load-run.mts
)
for k in "${!FILE[@]}"; do cp "${FILE[$k]}" "$BK/$k"; done
restore() { for k in "${!FILE[@]}"; do cp "$BK/$k" "${FILE[$k]}"; done; }
trap 'restore; rm -rf "$BK"' EXIT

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
total=0
killed=0
declare -A ran=() dead=()
run() { # exercise, label, old, new
  local ex=$1 label=$2
  restore
  mutate "${FILE[$ex]}" "$3" "$4" || { echo "BROKEN MUTANT: $label"; return; }
  if [ "$ex" = load ]; then
    SOLUTION=1 timeout 60 bash $E/ex-load/check-load.sh > "$BK/out.txt" 2>&1
  else
    SOLUTION=1 timeout 60 node $E/ex-$ex/check-$ex.mjs > "$BK/out.txt" 2>&1
  fi
  local code=$?
  total=$((total + 1))
  ran[$ex]=$(( ${ran[$ex]:-0} + 1 ))
  if [ $code != 0 ]; then
    killed=$((killed + 1))
    dead[$ex]=$(( ${dead[$ex]:-0} + 1 ))
    echo "KILLED   [$ex] $label (exit $code)"
  else
    echo "SURVIVED [$ex] $label"
  fi
}

echo '$ bash examples/4.9/exercises/probe-mutants.sh'
# ex-exec
run exec "no killSignal" \
  $'      killSignal: "SIGKILL", // a child may ignore SIGTERM\n' ''
run exec "no timeout" $'      timeout: limits.timeoutMs,\n' ''
run exec "no maxBuffer" $'      maxBuffer: limits.maxBytes,\n' ''
run exec "limit ten times too big" 'maxBuffer: limits.maxBytes,' \
  'maxBuffer: limits.maxBytes * 10,'
run exec "output limit not mapped" \
  'if (failed.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {' \
  'if (false) {'
run exec "timeout not mapped" 'if (failed.timedOut === true) {' 'if (false) {'
run exec "exit code lost" 'throw new ExitError(failed.code)' 'throw new ExitError(1)'
run exec "exit not mapped" 'if (typeof failed.code === "number") throw' 'if (false) throw'
run exec "stderr dropped" $'return { stdout, stderr };\n  } catch' \
  $'return { stdout, stderr: "" };\n  } catch'
run exec "stdout dropped" $'return { stdout, stderr };\n  } catch' \
  $'return { stdout: "", stderr };\n  } catch'
run exec "TimeoutError renamed" 'name = "TimeoutError";' 'name = "Error";'
# ex-ipc
run ipc "json not tried" 'json: changed(await echo("json", value)),' 'json: [],'
run ipc "advanced sent as json" 'echo("advanced", value)' 'echo("json", value)'
run ipc "compared by identity" '!isDeepStrictEqual(back[key], value[key])' \
  'back[key] !== value[key]'
run ipc "missing key not reported" '!(key in back) || ' ''
run ipc "child not killed" '    child.kill("SIGKILL");' ''
run ipc "child not awaited" \
  '    if (child.exitCode === null && child.signalCode === null) await once(' \
  '    if (false) await once('
run ipc "keys sorted" 'Object.keys(value).filter(' 'Object.keys(value).sort().filter('
run ipc "serialization ignored" 'fork(childUrl, { serialization: mode })' 'fork(childUrl)'
# ex-arg
run arg "pattern not anchored" '/^[A-Za-z0-9._-]+$/' '/[A-Za-z0-9._-]+/'
run arg "start not anchored" '/^[A-Za-z0-9._-]+$/' '/[A-Za-z0-9._-]+$/'
run arg "end not anchored" '/^[A-Za-z0-9._-]+$/' '/^[A-Za-z0-9._-]+/'
run arg "empty accepted" '+$/;' '*$/;'
run arg "leading dash allowed" ' || value.startsWith("-")' ''
run arg "space allowed" '[A-Za-z0-9._-]' '[A-Za-z0-9._ -]'
run arg "multiline flag" '+$/;' '+$/m;'
run arg "no end-of-options" '["--", safeArg(name)]' '[safeArg(name)]'
run arg "name not checked in toolArgs" '["--", safeArg(name)]' '["--", name]'
run arg "a plain Error" 'throw new TypeError(' 'throw new Error('
# ex-kill
run kill "only the child" 'process.kill(-(child.pid as number), "SIGKILL");' \
  'child.kill("SIGKILL");'
run kill "the pid, not the group" '-(child.pid as number)' '(child.pid as number)'
run kill "exit not awaited" $'  await exited;\n}' '}'
run kill "no SIGKILL" 'process.kill(-(child.pid as number), "SIGKILL");' \
  'process.kill(-(child.pid as number), 0);'
# ex-budget
run budget "one budget for all" 'let policy = policies.get(slot);' \
  'let policy = policies.get(0);'
run budget "give-up forgotten" \
  'if (decision.action === "give-up") down.set(slot, decision);' ''
run budget "planned exit after give-up" \
  'if (finished !== undefined && !planned) return finished;' \
  'if (finished !== undefined) return finished;'
run budget "give-up for every slot" 'const finished = down.get(slot);' \
  'const finished = down.get(slot) ?? [...down.values()][0];'
run budget "four crashes allowed" 'createRestartPolicy(options);' \
  'createRestartPolicy({ ...options, maxRestarts: 4 });'
run budget "window ignored" 'createRestartPolicy(options);' \
  'createRestartPolicy({ ...options, windowMs: 1e12 });'
run budget "no backoff" 'createRestartPolicy(options);' \
  'createRestartPolicy({ ...options, backoffMs: 1 });'
# ex-load
run load "failed status not counted" 'if (!res.ok) failed++;' ''
run load "thrown request not counted" $'} catch {\n        failed++;' $'} catch {\n'
run load "one lane" 'Array.from({ length: options.concurrency }, lane)' \
  'Array.from({ length: 1 }, lane)'
run load "twice the lanes" 'Array.from({ length: options.concurrency }, lane)' \
  'Array.from({ length: options.concurrency * 2 }, lane)'
run load "rank off by one" 'sorted[rank - 1]' 'sorted[rank]'
run load "rank rounded down" 'Math.ceil(' 'Math.floor('
run load "no RangeError" 'if (sorted.length === 0) throw new RangeError("no samples");' ''
run load "rank may be 0" 'Math.max(1, ' 'Math.max(0, '
run load "throughput not rounded" 'Math.round(options.requests / seconds)' \
  'options.requests / seconds'
run load "p50 not rounded" 'p50: tenth(percentile(times, 50)),' \
  'p50: percentile(times, 50),'
run load "times sorted down" 'times.sort((a, b) => a - b);' 'times.sort((a, b) => b - a);'
run load "wrong request count" 'requests: options.requests,' 'requests: times.length + 1,'
restore
same=true
for k in "${!FILE[@]}"; do cmp -s "$BK/$k" "${FILE[$k]}" || same=false; done
echo "mutants: $total run, $killed killed, $((total - killed)) survived"
for ex in exec ipc arg kill budget load; do
  echo "  ex-$ex: ${dead[$ex]:-0} of ${ran[$ex]:-0} mutants killed"
done
$same && echo "after restore: the six solution files equal the originals"
LEFT='[a]o49-ex|[e]cho-child|[c]luster-server|^sleep 6[12]$'
echo "children left alive: $(pgrep -fc "$LEFT")"
