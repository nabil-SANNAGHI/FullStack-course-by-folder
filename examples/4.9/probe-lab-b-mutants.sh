#!/usr/bin/env bash
# file: examples/4.9/probe-lab-b-mutants.sh
# Mutants of the Lab B files (Section 4.9.12): one deliberate bug each; the four test
# files must fail, or the mutant is listed as a survivor. A mutant that hangs is ended
# by the 30 s test limit ("30 s limit") or by `timeout` (exit 124); after EVERY mutant
# the script lists the test and cluster processes still alive (a strict pattern), kills
# them by pid and reports them, so a leak is data, not a surprise. No mutant may make a
# worker listen: the tests give workers a bad PORT, and the script opens no port. Run
# from the repository root; it changes into acme-orders/. The originals are copied
# aside and restored on exit. Never run two copies of this script at once: they would
# edit the same files. It edits the files in the tree it lives in: run it in a scratch
# copy (git archive HEAD), or check `git diff` afterwards (the last lines print it).
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
RP=server/src/cluster/restart-policy.mts
CM=server/src/cluster/cluster-main.mts
WM=server/src/cluster/worker-main.mts
SC=server/bin/serve-cluster.mts
LD=server/bin/load.mts
FX=server/test/fixtures/cluster-crasher.mts
T1=server/test/restart-policy.test.mts
T2=server/test/cluster-main.test.mts
T3=server/test/serve-cluster.test.mts
T4=server/test/load.test.mts
FILES="$RP $CM $WM $SC $LD $FX $T1 $T2 $T3 $T4"
BK=$(mktemp -d)
for f in $FILES; do cp $f $BK/$(basename $f); done
restore() { for f in $FILES; do cp $BK/$(basename $f) $f; done; }
gitdiff() { git rev-parse --git-dir >/dev/null 2>&1 && git diff -- $FILES | md5sum; }
DIFF0=$(gitdiff)
trap 'restore; rm -rf "$BK"' EXIT
total=0; survived=0; leaks=0; names=()
STRICT='^[^ ]*node( .*)? .*(serve-cluster\.mts|cluster-crasher\.mts|server/test/(restart-policy|cluster-main|serve-cluster|load)\.test\.mts)'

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
# What a run left behind: pgrep -P cannot see it (a killed parent hands its children
# to init), so a strict command-line match is kept to processes whose working
# directory is this tree: another session's children, elsewhere, are not touched.
leftover() { # kills by pid what the run left behind
  local pids="" pid
  for pid in $(pgrep -f "$STRICT"); do
    [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$PWD" ] && pids="$pids $pid"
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
execute() { # sets code, failed, cancelled, limit, left
  timeout -k 5 100 node --test $T1 $T2 $T3 $T4 > $BK/out.txt 2>&1
  code=$?
  failed=$(grep -E '^ℹ fail ' $BK/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $BK/out.txt | grep -oE '[0-9]+$')
  limit=$(grep -c 'timed out after' $BK/out.txt)
  left=$(leftover)
}
run() {
  local label=$1
  apply "$@" || return
  execute
  total=$((total + 1))
  local note=""
  [ "$limit" -gt 0 ] && note=", 30 s limit"
  [ "$left" -gt 0 ] && { note="$note, LEFT $left by pid"; leaks=$((leaks + 1)); }
  if [ $code -eq 124 ] || [ $code -eq 137 ]; then
    echo "killed (exit $code$note): $label"
  elif [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ]; then
    echo "killed (${failed:-0} failed, ${cancelled:-0} cancelled$note): $label"
  else
    survived=$((survived + 1)); names+=("$label"); echo "SURVIVED: $label"
  fi
}

DELAY='const delayMs = backoffMs * 2 ** crashes.length;'
FILTER='crashes = crashes.filter((at) => nowMs - at < windowMs);'
echo '$ bash examples/4.9/probe-lab-b-mutants.sh'
echo "-- restart-policy.mts: the delay"
run "no doubling" $RP "$DELAY" 'const delayMs = backoffMs;'
run "exponent capped at 2" $RP "$DELAY" \
  'const delayMs = backoffMs * 2 ** Math.min(crashes.length, 2);'
run "tripling" $RP "$DELAY" 'const delayMs = backoffMs * 3 ** crashes.length;'
run "exponent one too high" $RP "$DELAY" \
  'const delayMs = backoffMs * 2 ** (crashes.length + 1);'
run "linear, not doubling" $RP "$DELAY" \
  'const delayMs = backoffMs * (crashes.length + 1);'
run "delay in seconds" $RP "$DELAY" 'const delayMs = backoffMs * 1000 * 2 ** crashes.length;'
run "delay capped at 25 ms" $RP "$DELAY" \
  'const delayMs = Math.min(25, backoffMs * 2 ** crashes.length);'
run "backoff ignored, always 10" $RP "$DELAY" 'const delayMs = 10 * 2 ** crashes.length;'
run "crash recorded before the delay is computed" $RP \
  $'      const delayMs = backoffMs * 2 ** crashes.length;\n      crashes.push(nowMs);' \
  $'      crashes.push(nowMs);\n      const delayMs = backoffMs * 2 ** crashes.length;'
run "crash never recorded" $RP '      crashes.push(nowMs);' ''
run "crash recorded at time 0" $RP 'crashes.push(nowMs);' 'crashes.push(0);'
echo "-- restart-policy.mts: the limit and the window"
run "one more restart allowed (>)" $RP 'crashes.length >= maxRestarts' 'crashes.length > maxRestarts'
run "one fewer restart allowed" $RP 'crashes.length >= maxRestarts' \
  'crashes.length >= maxRestarts - 1'
run "limit ignored" $RP 'crashes.length >= maxRestarts' 'crashes.length >= 1000'
run "limit of one" $RP 'crashes.length >= maxRestarts' 'crashes.length >= 1'
run "window never slides" $RP "      $FILTER" ''
run "filter result thrown away" $RP "$FILTER" 'crashes.filter((at) => nowMs - at < windowMs);'
run "window edge inclusive (<=)" $RP 'nowMs - at < windowMs' 'nowMs - at <= windowMs'
run "window inverted (>)" $RP 'nowMs - at < windowMs' 'nowMs - at > windowMs'
run "window twice as long" $RP 'nowMs - at < windowMs' 'nowMs - at < windowMs * 2'
run "window half as long" $RP 'nowMs - at < windowMs' 'nowMs - at < windowMs / 2'
run "window measured from zero" $RP 'nowMs - at < windowMs' 'nowMs < windowMs'
run "window length ignored" $RP 'nowMs - at < windowMs' 'nowMs - at < 1_000_000'
run "limit and window swapped" $RP 'const { maxRestarts, windowMs, backoffMs } = options;' \
  'const { maxRestarts: windowMs, windowMs: maxRestarts, backoffMs } = options;'
echo "-- restart-policy.mts: planned exits and EXIT_CONFIG"
run "planned exit not checked" $RP '      if (planned) return { action: "leave" };' ''
run "planned exit restarted" $RP 'if (planned) return { action: "leave" };' \
  'if (planned) return { action: "restart", delayMs: 0 };'
run "planned exit gives up" $RP 'if (planned) return { action: "leave" };' \
  'if (planned) return { action: "give-up", reason: "crash loop" };'
run "planned exit counted" $RP 'if (planned) return { action: "leave" };' \
  'if (planned) { crashes.push(nowMs); return { action: "leave" }; }'
run "planned means not planned" $RP 'if (planned) return' 'if (!planned) return'
run "planned checked after EXIT_CONFIG" $RP \
  $'      if (planned) return { action: "leave" };\n' '' \
  $RP '      crashes = crashes.filter' \
  $'      if (planned) return { action: "leave" };\n      crashes = crashes.filter'
run "EXIT_CONFIG not checked" $RP \
  $'      if (code === EXIT_CONFIG) {\n        return { action: "give-up", reason: "invalid configuration" };\n      }\n' ''
run "wrong config code (1)" $RP 'code === EXIT_CONFIG' 'code === 1'
run "config check inverted" $RP 'code === EXIT_CONFIG' 'code !== EXIT_CONFIG'
run "signal exit treated as config" $RP 'code === EXIT_CONFIG' \
  'code === EXIT_CONFIG || code === null'
run "any non-zero code treated as config" $RP 'code === EXIT_CONFIG' \
  'code !== 0 && code !== null'
run "config reason says crash loop" $RP 'reason: "invalid configuration" };' \
  'reason: "crash loop" };'
run "loop reason says configuration" $RP 'reason: "crash loop" };' \
  'reason: "invalid configuration" };'
echo "-- cluster-main.mts: the worker count"
run "default two workers" $CM 'if (text === undefined) return 1;' 'if (text === undefined) return 2;'
run "default zero workers" $CM 'if (text === undefined) return 1;' 'if (text === undefined) return 0;'
run "default is the core count" $CM 'if (text === undefined) return 1;' \
  'if (text === undefined) return cores;'
run "no cap" $CM 'return Math.min(Number(text), cores);' 'return Number(text);'
run "cap one below the cores" $CM 'return Math.min(Number(text), cores);' \
  'return Math.min(Number(text), cores - 1);'
run "cap at two" $CM 'return Math.min(Number(text), cores);' 'return Math.min(Number(text), 2);'
run "max instead of min" $CM 'return Math.min(Number(text), cores);' \
  'return Math.max(Number(text), cores);'
run "regex not anchored" $CM '!/^\d+$/.test(text)' '!/\d+/.test(text)'
run "regex allows a sign" $CM '!/^\d+$/.test(text)' '!/^-?\d+$/.test(text)'
run "regex allows a plus sign" $CM '!/^\d+$/.test(text)' '!/^\+?\d+$/.test(text)'
run "zero allowed" $CM 'Number(text) < 1' 'Number(text) < 0'
run "no minimum" $CM ' || Number(text) < 1' ''
run "regex allows a decimal point" $CM '!/^\d+$/.test(text)' '!/^[\d.]+$/.test(text)'
run "error names the wrong variable" $CM 'new ConfigError(["WORKERS"])' \
  'new ConfigError(["WORKER"])'
run "error names nothing" $CM 'new ConfigError(["WORKERS"])' 'new ConfigError([])'
run "plain Error, not ConfigError" $CM 'throw new ConfigError(["WORKERS"]);' \
  'throw new Error("WORKERS");'
echo "-- cluster-main.mts: start and restart"
run "one worker too many" $CM 'i < options.workers; i++' 'i <= options.workers; i++'
run "one worker too few" $CM 'let i = 0; i < options.workers' 'let i = 1; i < options.workers'
run "always one worker" $CM 'i < options.workers; i++' 'i < 1; i++'
run "exit listener never added" $CM '  cluster.on("exit", onExit);' ''
run "no start log" $CM '    log.info("worker started", { worker: worker.id, pid: worker.process.pid });' ''
run "start log without the pid" $CM 'log.info("worker started", { worker: worker.id, pid: worker.process.pid });' \
  'log.info("worker started", { worker: worker.id });'
run "restart immediately, no delay" $CM \
  $'    const cancel = delay(decision.delayMs, () => {\n      pending.delete(cancel);\n      if (!stopped) start();\n    });\n    pending.add(cancel);' \
  '    start();'
run "restart with the wrong delay" $CM 'delay(decision.delayMs,' 'delay(0,'
run "restart delay doubled" $CM 'delay(decision.delayMs,' 'delay(decision.delayMs * 2,'
run "no restart ever" $CM '      if (!stopped) start();' ''
run "restart starts two workers" $CM '      if (!stopped) start();' \
  $'      if (!stopped) { start(); start(); }'
run "restart ignores stop" $CM '      if (!stopped) start();' '      start();'
run "pending restart not forgotten" $CM '      pending.delete(cancel);' ''
run "restart not tracked" $CM '    pending.add(cancel);' ''
run "planned exit restarted" $CM \
  '    if (decision.action === "leave") return void log.info("worker left", fields);' ''
run "no log for a planned exit" $CM 'return void log.info("worker left", fields);' \
  'return;'
run "exit log at info" $CM 'log.warn("worker exited"' 'log.info("worker exited"'
run "exit log without restartInMs" $CM '{ ...fields, restartInMs: decision.delayMs }' \
  'fields'
run "exit log without the pid" $CM 'pid: worker.process.pid, code, signal };' 'code, signal };'
run "exit log without the signal" $CM 'pid: worker.process.pid, code, signal };' \
  'pid: worker.process.pid, code };'
run "exit log with the id as pid" $CM 'pid: worker.process.pid, code, signal };' \
  'pid: worker.id, code, signal };'
run "planned flag always false" $CM 'policy.onExit(now(), worker.exitedAfterDisconnect, code)' \
  'policy.onExit(now(), false, code)'
run "planned flag always true" $CM 'policy.onExit(now(), worker.exitedAfterDisconnect, code)' \
  'policy.onExit(now(), true, code)'
run "code hidden from the policy" $CM 'policy.onExit(now(), worker.exitedAfterDisconnect, code)' \
  'policy.onExit(now(), worker.exitedAfterDisconnect, null)'
run "injected clock ignored" $CM 'policy.onExit(now(), worker' 'policy.onExit(Date.now(), worker'
run "clock frozen at 0" $CM 'const { now = () => performance.now(), delay = setTimer } = options;' \
  'const { now = () => 0, delay = setTimer } = options;'
echo "-- cluster-main.mts: give up and stop"
run "give-up not reported" $CM '      return onGiveUp(decision.reason);' '      return;'
run "give-up always reports a crash loop" $CM 'return onGiveUp(decision.reason);' \
  'return onGiveUp("crash loop");'
run "give-up reported twice" $CM 'return onGiveUp(decision.reason);' \
  'return (onGiveUp(decision.reason), onGiveUp(decision.reason));'
run "give-up reported before stop" $CM \
  $'      stop();\n      return onGiveUp(decision.reason);' \
  $'      onGiveUp(decision.reason);\n      return stop();'
run "give-up does not stop" $CM $'      stop();\n      return onGiveUp' '      return onGiveUp'
run "give-up log removed" $CM '      log.error("giving up", { ...fields, reason: decision.reason });' ''
run "give-up log at warn" $CM 'log.error("giving up"' 'log.warn("giving up"'
run "give-up log without the reason" $CM '{ ...fields, reason: decision.reason }' 'fields'
run "stop does not set the flag" $CM '    stopped = true;' ''
run "stop does not cancel timers" $CM '    for (const cancel of pending) cancel();' ''
run "stop does not clear the set" $CM '    pending.clear();' ''
run "stop keeps the listener" $CM '    cluster.off("exit", onExit);' ''
run "stop removes the wrong event" $CM 'cluster.off("exit", onExit);' 'cluster.off("online", onExit);'
run "exit handler ignores the flag" $CM '    if (stopped) return;
    const fields' '    const fields'
run "default timer never cancelled" $CM '  return () => clearTimeout(timer); //' '  return () => {}; //'
run "default timer unref'd" $CM 'const timer = setTimeout(run, ms);' \
  'const timer = setTimeout(run, ms).unref();'
run "default timer in seconds" $CM 'setTimeout(run, ms);' 'setTimeout(run, ms * 1000);'
run "default timer ignores the delay" $CM 'setTimeout(run, ms);' 'setTimeout(run, 0);'
echo "-- cluster-main.mts: a timer that outlives the primary"
run "interval never cleared" $CM '  cluster.on("exit", onExit);' \
  $'  cluster.on("exit", onExit);\n  setInterval(() => {}, 1000);'
run "interval, unref'd" $CM '  cluster.on("exit", onExit);' \
  $'  cluster.on("exit", onExit);\n  setInterval(() => {}, 1000).unref();'
echo "-- the crasher fixture and the real cluster"
run "crasher never exits" $FX '  process.exit(Number(mode));' '  setInterval(() => {}, 1000);'
run "crasher exits 0" $FX 'process.exit(Number(mode));' 'process.exit(0);'
run "crasher exits 2" $FX 'process.exit(Number(mode));' 'process.exit(2);'
run "crasher exit code ignored" $FX 'process.exit(Number(mode));' 'process.exit(1);'
run "real test: wrong fixture mode" $T2 'args: ["1"]' 'args: ["2"]'
run "real test: no restarts allowed" $T2 'maxRestarts: 2, windowMs: 60_000, backoffMs: 1' \
  'maxRestarts: 0, windowMs: 60_000, backoffMs: 1'
run "real test: window of 0 ms" $T2 'maxRestarts: 2, windowMs: 60_000, backoffMs: 1' \
  'maxRestarts: 2, windowMs: 0, backoffMs: 1'
echo "-- hang: what t.after() is for"
# A hang with the cleanup intact must end and leave nothing; the same hang with the
# cleanup removed must leave a child (and the run itself never ends).
run "crasher never exits, cleanup kept" $FX '  process.exit(Number(mode));' \
  '  setInterval(() => {}, 1000);'
run "crasher never exits, cleanup removed" $FX '  process.exit(Number(mode));' \
  '  setInterval(() => {}, 1000);' \
  $T2 '      if (pid !== undefined && !worker?.isDead()) process.kill(pid, "SIGKILL");' ''
run "interval in the primary, cleanup kept" $CM '  cluster.on("exit", onExit);' \
  $'  cluster.on("exit", onExit);\n  setInterval(() => {}, 1000);'
echo "-- worker-main.mts (only the configuration error is tested; the rest is the demo's)"
run "config error exits 1" $WM 'process.exit(EXIT_CONFIG); // the' 'process.exit(1); // the'
run "config error exits 0" $WM 'process.exit(EXIT_CONFIG); // the' 'process.exit(0); // the'
run "config error to stdout" $WM 'writeSync(2, `${error.message}\n`);' \
  'writeSync(1, `${error.message}\n`);'
run "config error prints the value" $WM 'writeSync(2, `${error.message}\n`);' \
  'writeSync(2, `${error.message} ${env["PORT"]}\n`);'
run "config error silent" $WM '    writeSync(2, `${error.message}\n`); // the variable names, never a value' ''
run "config error without exit" $WM '    process.exit(EXIT_CONFIG); // the primary does not restart this (Section 4.9.8)' ''
run "config error: not-ConfigError guard removed" $WM \
  '    if (!(error instanceof ConfigError)) throw error;' ''
run "config read from a fixed object" $WM 'config = loadConfig(env);' \
  'config = loadConfig({ ...env, LOG_LEVEL: "error" });'
run "process handlers not installed" $WM '  installProcessHandlers({ log: crashLog.child(who) });' ''
run "crash log without who" $WM 'installProcessHandlers({ log: crashLog.child(who) });' \
  'installProcessHandlers({ log: crashLog });'
run "worker log without who (no worker, no pid)" $WM \
  'level: config.LOG_LEVEL }).child(who);' 'level: config.LOG_LEVEL });'
run "who without the pid" $WM 'const who = { worker: cluster.worker?.id, pid: process.pid };' \
  'const who = { worker: cluster.worker?.id };'
run "who without the worker id" $WM 'const who = { worker: cluster.worker?.id, pid: process.pid };' \
  'const who = { pid: process.pid };'
run "who with the primary pid" $WM 'pid: process.pid };' 'pid: process.ppid };'
run "log level ignored" $WM 'level: config.LOG_LEVEL })' 'level: "debug" })'
run "order stored line removed" $WM \
  '  events.on("order.stored", (e) => log.info("order stored", { ref: e.ref }));' ''
run "store dir ignored" $WM 'openOrderStore(config.DATA_DIR)' 'openOrderStore(".")'
run "body limit ignored" $WM '    bodyLimit: config.BODY_LIMIT_BYTES,' ''
run "export reads the wrong file" $WM 'path.join(config.DATA_DIR, LOG_NAME)' \
  'path.join(config.DATA_DIR, "other.ndjson")'
run "listens on the next port" $WM 'listen(server, config.PORT)' 'listen(server, config.PORT + 1)'
run "no listening line" $WM '  log.info("listening", { port, config: describeConfig(config) });' ''
run "listening line shows the secret" $WM 'config: describeConfig(config) }' 'config }'
run "server never started (no listen)" $WM \
  '  const port = await listen(server, config.PORT);' '  const port = 0; void listen;'
echo "-- serve-cluster.mts"
run "default two workers" $SC 'workerCount(text, os.availableParallelism())' \
  'workerCount(text ?? "2", os.availableParallelism())'
run "no cap" $SC 'workerCount(text, os.availableParallelism())' \
  'workerCount(text, 1000)'
run "environment beats the flag" $SC 'values.workers ?? process.env["WORKERS"]' \
  'process.env["WORKERS"] ?? values.workers'
run "flag ignored" $SC 'values.workers ?? process.env["WORKERS"]' 'process.env["WORKERS"]'
run "environment ignored" $SC 'values.workers ?? process.env["WORKERS"]' 'values.workers'
run "bad WORKERS exits 1" $SC $'    writeSync(2, `${error.message}\\n`);\n    process.exit(EXIT_CONFIG);' \
  $'    writeSync(2, `${error.message}\\n`);\n    process.exit(1);'
run "bad WORKERS silent" $SC $'    writeSync(2, `${error.message}\\n`);\n    process.exit(EXIT_CONFIG);' \
  '    process.exit(EXIT_CONFIG);'
run "bad WORKERS rethrown" $SC '    if (!(error instanceof ConfigError)) throw error;' \
  '    throw error;'
run "bad WORKERS ignored (one worker)" $SC 'workers = workerCount(text, os.availableParallelism());' \
  'workers = 1; void workerCount;'
run "give-up always exits 1" $SC 'process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE)' \
  'process.exit(EXIT_FAILURE)'
run "give-up always exits 2" $SC 'process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE)' \
  'process.exit(EXIT_CONFIG)'
run "give-up inverted" $SC 'reason === "invalid configuration" ?' 'reason !== "invalid configuration" ?'
run "give-up exits 0" $SC 'process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE)' \
  'process.exit(0)'
run "give-up does not exit (the primary hangs)" $SC \
  '      process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE),' \
  '      void reason,'
run "primary log without role" $SC '.child({ role: "primary" })' ''
run "primary handlers not installed" $SC '  installProcessHandlers({ log });' ''
run "workers run in the primary too" $SC '} else {
  await startWorker(process.env);
}' '}
await startWorker(process.env);'
run "policy: no restarts" $SC 'maxRestarts: 5,' 'maxRestarts: 0,'
run "policy: 1000 restarts" $SC 'maxRestarts: 5,' 'maxRestarts: 1000,'
run "policy: window of 1 ms" $SC 'windowMs: 60_000,' 'windowMs: 1,'
run "policy: backoff 0" $SC 'backoffMs: 200' 'backoffMs: 0'
run "policy: backoff 10 s" $SC 'backoffMs: 200' 'backoffMs: 10_000'
run "worker gets the wrong env" $SC 'await startWorker(process.env);' 'await startWorker({});'
echo "-- load.mts"
run "rank rounded down" $LD 'Math.ceil((p / 100) * sorted.length)' 'Math.floor((p / 100) * sorted.length)'
run "rank rounded to nearest" $LD 'Math.ceil((p / 100) * sorted.length)' 'Math.round((p / 100) * sorted.length)'
run "rank one too high" $LD 'Math.ceil((p / 100) * sorted.length)' 'Math.ceil((p / 100) * sorted.length) + 1'
run "p as a fraction of ten" $LD '(p / 100)' '(p / 10)'
run "rank not clamped to 1" $LD 'Math.max(1, Math.ceil((p / 100) * sorted.length))' \
  'Math.ceil((p / 100) * sorted.length)'
run "empty input not checked" $LD '  if (sorted.length === 0) throw new RangeError("no samples");' ''
run "empty input throws TypeError" $LD 'throw new RangeError("no samples")' 'throw new TypeError("no samples")'
run "empty input returns NaN" $LD 'throw new RangeError("no samples");' 'return Number.NaN;'
run "last sample never reachable" $LD 'sorted[rank - 1] as number' 'sorted[Math.min(rank, sorted.length - 1) - 1] as number'
run "percentile of the unsorted order" $LD \
  '  const sorted = [...times].sort((a, b) => a - b);' '  const sorted = times;'
run "sorted descending" $LD '[...times].sort((a, b) => a - b);' \
  '[...times].sort((a, b) => b - a);'
run "sorted in place" $LD '[...times].sort((a, b) => a - b);' 'times.sort((a, b) => a - b);'
run "one request too many" $LD 'while (started < options.requests) {' 'while (started <= options.requests) {'
run "one request too few" $LD 'while (started < options.requests) {' 'while (started < options.requests - 1) {'
run "requests not counted" $LD '      started++;' ''
run "concurrency ignored" $LD 'Array.from({ length: options.concurrency }, lane)' 'Array.from({ length: 1 }, lane)'
run "concurrency doubled" $LD 'Array.from({ length: options.concurrency }, lane)' 'Array.from({ length: options.concurrency * 2 }, lane)'
run "lanes not awaited" $LD 'await Promise.all(Array.from({ length: options.concurrency }, lane));' \
  'Promise.all(Array.from({ length: options.concurrency }, lane));'
run "bad status not counted" $LD '        if (!res.ok) failed++;' ''
run "good status counted as failure" $LD 'if (!res.ok) failed++;' 'if (res.ok) failed++;'
run "thrown request not counted" $LD '      } catch {
        failed++;
      }' '      } catch {}'
run "body never read" $LD '        await res.arrayBuffer(); // the response is finished when its body is read' ''
run "failed requests not timed" $LD '      times.push(performance.now() - begin);' ''
run "time includes the whole run" $LD 'times.push(performance.now() - begin);' 'times.push(performance.now());'
run "throughput inverted" $LD 'options.requests / seconds' 'seconds / options.requests'
run "throughput in requests per millisecond" $LD 'options.requests / seconds' 'options.requests / (seconds * 1000)'
run "requests reported wrongly" $LD '    requests: options.requests,' '    requests: 0,'
run "p50 reported as p95" $LD '    p50: tenth(percentile(sorted, 50)),' \
  '    p50: tenth(percentile(sorted, 95)),'
run "p95 reported as p99" $LD '    p95: tenth(percentile(sorted, 95)),' \
  '    p95: tenth(percentile(sorted, 99)),'
run "p99 reported as the maximum" $LD 'p99: tenth(percentile(sorted, 99))' \
  'p99: tenth(percentile(sorted, 100))'
run "rounded to an integer, not a tenth" $LD \
  'const tenth = (ms: number): number => Math.round(ms * 10) / 10;' \
  'const tenth = (ms: number): number => Math.round(ms);'
run "failed counts only 5xx" $LD '        if (!res.ok) failed++;' \
  '        if (res.status >= 500) failed++;'
run "no rounding" $LD 'const tenth = (ms: number): number => Math.round(ms * 10) / 10;' \
  'const tenth = (ms: number): number => ms;'
run "main guard removed (the import runs the CLI)" $LD 'if (import.meta.main) {' 'if (true) {'
run "CLI: default requests 1" $LD 'values.requests ?? 400' 'values.requests ?? 1'
run "CLI: usage error exits 1" $LD '    process.exit(2);' '    process.exit(1);'
run "CLI: no usage check" $LD '  if (url === undefined || !(requests >= 1) || !(concurrency >= 1)) {' \
  '  if (false) {'
restore
echo "mutants: $total, killed: $((total - survived)), survived: $survived"
for n in "${names[@]}"; do echo "  survivor: $n"; done
echo "runs that left a process behind (killed by pid): $leaks"
ok=yes
for f in $FILES; do cmp -s $BK/$(basename $f) $f || ok=no; done
[ $ok = yes ] && echo "after restore: all ten files equal the originals"
if git rev-parse --git-dir >/dev/null 2>&1; then
  echo "git diff of the mutated files unchanged: \
$([ "$DIFF0" = "$(gitdiff)" ] && echo yes || echo NO)"
else echo "git diff: not a git tree"; fi
echo "processes left now: $(pgrep -fc "$STRICT")"
