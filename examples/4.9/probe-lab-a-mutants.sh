#!/usr/bin/env bash
# file: examples/4.9/probe-lab-a-mutants.sh
# Mutants of the Lab A files (Section 4.9.11): one deliberate bug each; the two test
# files must fail, or the mutant is listed as a survivor. A mutant that hangs is ended
# by the 30 s test limit ("30 s limit") or by `timeout` (exit 124); after EVERY mutant the script lists the test
# and child processes still alive (a strict pattern), kills them by pid and reports
# them, so a leak is data, not a surprise. Run from the repository root; it changes
# into acme-orders/. The originals are copied aside and restored on exit. Never run
# two copies of this script at once: they would edit the same files. It edits the files
# in the tree it lives in: run it in a scratch copy (git archive HEAD), or check
# `git diff` afterwards (the last lines print whether it changed).
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
RT=server/src/child/run-tool.mts
SP=server/src/child/summary-process.mts
RS=server/src/child/run-summary.mts
T1=server/test/run-tool.test.mts
T2=server/test/run-summary.test.mts
FILES="$RT $SP $RS $T1 $T2"
BK=$(mktemp -d)
for f in $FILES; do cp $f $BK/$(basename $f); done
restore() { for f in $FILES; do cp $BK/$(basename $f) $f; done; }
gitdiff() { git rev-parse --git-dir >/dev/null 2>&1 && git diff -- $FILES | md5sum; }
DIFF0=$(gitdiff)
trap 'restore; rm -rf "$BK"' EXIT
total=0; survived=0; leaks=0; names=()
STRICT='^[^ ]*node( .*)? .*(summary-process\.mts|server/test/run-(tool|summary)\.test\.mts|setInterval\(\(\) => \{\}, 1000\))'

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
  timeout -k 5 100 node --test server/test/run-tool.test.mts \
    server/test/run-summary.test.mts > $BK/out.txt 2>&1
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

echo '$ bash examples/4.9/probe-lab-a-mutants.sh'
echo "-- run-tool.mts: the options"
run "shell: true" $RT 'maxBuffer: options.maxBuffer,' \
  $'maxBuffer: options.maxBuffer,\n    shell: true,'
run "no timeout" $RT '    timeout: options.timeoutMs,' ''
run "timeout one millisecond more" $RT 'timeout: options.timeoutMs,' \
  'timeout: options.timeoutMs + 1,'
run "timeout one millisecond less" $RT 'timeout: options.timeoutMs,' \
  'timeout: options.timeoutMs - 1,'
run "timeout in seconds" $RT 'timeout: options.timeoutMs,' \
  'timeout: options.timeoutMs * 1000,'
run "no killSignal (SIGTERM by default)" $RT \
  '    killSignal: "SIGKILL", // a child may ignore SIGTERM (Section 4.9.3)' ''
run "killSignal SIGTERM" $RT 'killSignal: "SIGKILL", //' 'killSignal: "SIGTERM", //'
run "killSignal SIGINT" $RT 'killSignal: "SIGKILL", //' 'killSignal: "SIGINT", //'
run "killSignal SIGHUP" $RT 'killSignal: "SIGKILL", //' 'killSignal: "SIGHUP", //'
run "no byte limit (1 MiB default)" $RT '    maxBuffer: options.maxBuffer,' ''
run "byte limit one more" $RT 'maxBuffer: options.maxBuffer,' \
  'maxBuffer: options.maxBuffer + 1,'
run "byte limit one less" $RT 'maxBuffer: options.maxBuffer,' \
  'maxBuffer: options.maxBuffer - 1,'
run "byte limit unlimited" $RT 'maxBuffer: options.maxBuffer,' 'maxBuffer: Infinity,'
run "signal not forwarded to execFile" $RT '    signal: options.signal,' ''
run "arguments dropped" $RT 'run(file, args, {' 'run(file, [], {'
echo "-- run-tool.mts: the abort escalation"
run "abort does not send SIGKILL" $RT \
  'const stop = (): void => void call.child.kill("SIGKILL");' \
  'const stop = (): void => {};'
run "abort sends SIGTERM only" $RT 'call.child.kill("SIGKILL")' 'call.child.kill("SIGTERM")'
run "abort listener never added" $RT \
  'options.signal?.addEventListener("abort", stop, { once: true });' ''
run "already-aborted signal not handled" $RT \
  'if (options.signal?.aborted === true) stop();' ''
run "abort listener never removed" $RT \
  '    options.signal?.removeEventListener("abort", stop);' ''
run "abort listener not once" $RT \
  'options.signal?.addEventListener("abort", stop, { once: true });' \
  'options.signal?.addEventListener("abort", stop);'
echo "-- run-tool.mts: the mapping"
run "retryable always" $RT 'retryable: reason === "timeout",' 'retryable: true,'
run "retryable never" $RT 'retryable: reason === "timeout",' 'retryable: false,'
run "retryable also for signal" $RT 'retryable: reason === "timeout",' \
  'retryable: reason === "timeout" || reason === "signal",'
run "retryable also for output-too-large" $RT 'retryable: reason === "timeout",' \
  'retryable: reason === "timeout" || reason === "output-too-large",'
run "retryable for everything but exit" $RT 'retryable: reason === "timeout",' \
  'retryable: reason !== "exit",'
run "abort case dropped" $RT \
  '  if (error.name === "AbortError") return "aborted";' ''
run "output-too-large case dropped" $RT \
  '  if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return "output-too-large";' ''
run "not-found mapped to exit" $RT '  if (error.code === "ENOENT") return "not-found";' \
  '  if (error.code === "ENOENT") return "exit";'
run "not-found case dropped" $RT '  if (error.code === "ENOENT") return "not-found";' ''
run "timeout case dropped" $RT '  if (error.timedOut === true) return "timeout";' ''
run "timeout read from killed" $RT 'error.timedOut === true' 'error.killed === true'
run "signal checked before timeout" $RT \
  '  if (error.timedOut === true) return "timeout";' \
  $'  if (typeof error.signal === "string") return "signal";\n  if (error.timedOut === true) return "timeout";'
run "exit case dropped" $RT '  if (typeof error.code === "number") return "exit";' ''
run "exit for any code but null-less" $RT 'typeof error.code === "number"' \
  'error.code !== undefined'
run "signal case dropped" $RT '  if (typeof error.signal === "string") return "signal";' ''
run "signal case loosened" $RT 'typeof error.signal === "string"' \
  'error.signal !== undefined'
run "unknown failures become exit" $RT \
  '    if (reason === undefined) throw error; // not an outside-program failure: a bug' \
  '    if (reason === undefined) throw new ToolError("exit", file, error);'
run "code SAVE_FAILED" $RT 'super("SUPPLIER_UNAVAILABLE", `' 'super("SAVE_FAILED" as never, `'
run "cause dropped" $RT $'      cause,\n' ''
run "subject is not the file" $RT 'throw new ToolError(reason, file, error);' \
  'throw new ToolError(reason, "tool", error);'
run "timeout message emptied" $RT 'timeout: "did not finish in time",' 'timeout: "",'
run "aborted message changed" $RT 'aborted: "was cancelled",' 'aborted: "stopped",'
run "exit message changed" $RT 'exit: "exited with an error",' 'exit: "failed",'
run "signal message changed" $RT 'signal: "was killed by a signal",' \
  'signal: "was stopped",'
run "output-too-large message changed" $RT \
  '"output-too-large": "printed more than the byte limit",' \
  '"output-too-large": "printed too much",'
run "message carries the arguments" $RT 'throw new ToolError(reason, file, error);' \
  'throw new ToolError(reason, `${file} ${args.join(" ")}`, error);'
run "name left as AppError" $RT 'name = "ToolError";' 'name = "AppError";'
run "stdout and stderr swapped" $RT 'return { stdout, stderr };' \
  'return { stdout: stderr, stderr: stdout };'
echo "-- summary-process.mts"
run "message not validated" $SP 'if (!isSummaryRequest(message)) return finish(1);' ''
run "guard accepts anything" $SP \
  'return typeof m.dir === "string" && typeof m.requestId === "string";' 'return true;'
run "guard ignores requestId" $SP \
  'return typeof m.dir === "string" && typeof m.requestId === "string";' \
  'return typeof m.dir === "string";'
run "guard ignores dir" $SP \
  'return typeof m.dir === "string" && typeof m.requestId === "string";' \
  'return typeof m.requestId === "string";'
run "guard lets null reach the fields" $SP \
  '  if (typeof message !== "object" || message === null) return false;' ''
run "rows counted, not refs" $SP 'tenantOf.set(row.value.ref, row.value.tenantId);' \
  'tenantOf.set(String(tenantOf.size), row.value.tenantId);'
run "first row per ref wins" $SP 'tenantOf.set(row.value.ref, row.value.tenantId);' \
  'if (!tenantOf.has(row.value.ref)) tenantOf.set(row.value.ref, row.value.tenantId);'
run "every order counted for one tenant" $SP \
  'tenantOf.set(row.value.ref, row.value.tenantId);' 'tenantOf.set(row.value.ref, "t1");'
run "a bad row is not rejected" $SP '        if (!row.ok) throw row.error;' ''
run "count adds two" $SP '(counts.get(tenant) ?? 0) + 1' '(counts.get(tenant) ?? 0) + 2'
run "request id not restored" $SP 'withContext(context, async () => {' \
  '((_c: unknown, fn: () => Promise<void>) => fn())(context, async () => {'
run "reply id read from the message" $SP \
  'requestId: getContext()?.requestId ?? "", counts' 'requestId: message.requestId, counts'
run "reply id empty" $SP 'requestId: getContext()?.requestId ?? "", counts' \
  'requestId: "", counts'
run "restored tenant empty" $SP 'tenantId: "*"' 'tenantId: ""'
run "failure exits 0" $SP '}).catch(() => finish(1));' '}).catch(() => finish(0));'
run "failure not caught" $SP '}).catch(() => finish(1));' '});'
run "exit code never set" $SP '  process.exitCode = exitCode;' ''
run "channel never disconnected" $SP '  process.disconnect?.(); //' '  void 0; //'
run "reply sent, child not finished" $SP 'send(reply, () => finish(0));' 'send(reply);'
echo "-- run-summary.mts"
run "serialization json" $RS 'serialization: "advanced",' 'serialization: "json",'
run "serialization left at the default" $RS '      serialization: "advanced",' ''
run "child output inherited" $RS 'stdio: ["ignore", "ignore", "ignore", "ipc"],' \
  'stdio: ["ignore", "inherit", "inherit", "ipc"],'
run "child output piped, never read" $RS \
  'stdio: ["ignore", "ignore", "ignore", "ipc"],' 'stdio: ["pipe", "pipe", "pipe", "ipc"],'
run "no timeout" $RS '      timeout: options.timeoutMs,' ''
run "no killSignal" $RS '      killSignal: "SIGKILL",' ''
run "killSignal SIGTERM" $RS 'killSignal: "SIGKILL",' 'killSignal: "SIGTERM",'
run "signal not forwarded" $RS '      signal: options.signal,' ''
run "request never sent" $RS \
  $'    child.send(request, (error) => {\n      if (error !== null) child.kill("SIGKILL");\n    });' ''
run "request carries a fixed id" $RS 'const request: SummaryRequest = { dir, requestId };' \
  'const request: SummaryRequest = { dir, requestId: "req-1" };'
run "failed send does not kill" $RS '      if (error !== null) child.kill("SIGKILL");' ''
run "onSpawn never called" $RS '    options.onSpawn?.(child);' ''
run "reply ignored" $RS 'if (isReply(message)) reply = message;' 'void message;'
run "reply kept only if first" $RS 'if (isReply(message)) reply = message;' \
  'if (isReply(message) && reply === undefined) reply = message;'
run "reply guard accepts anything" $RS \
  'return typeof m.requestId === "string" && m.counts instanceof Map;' 'return true;'
run "reply guard ignores the Map" $RS \
  'return typeof m.requestId === "string" && m.counts instanceof Map;' \
  'return typeof m.requestId === "string";'
run "reply discarded" $RS 'if (reply !== undefined) return resolve(reply);' ''
run "exit instead of close" $RS 'child.on("close", (code, signal) => {' \
  'child.on("exit", (code, signal) => {'
run "abort not recognised" $RS 'aborted = error.name === "AbortError";' 'aborted = false;'
run "aborted set by any error" $RS 'aborted = error.name === "AbortError";' 'aborted = true;'
run "timeout case dropped" $RS \
  '      else if (child.timedOut === true) reason = "timeout";' ''
run "timeout read from killed" $RS 'child.timedOut === true' 'child.killed'
run "signal case dropped" $RS '      else if (signal !== null) reason = "signal";' ''
run "cause without the signal" $RS '{ code, signal }));' '{ code }));'
run "failure always exit" $RS 'reject(new ToolError(reason,' 'reject(new ToolError("exit",'
echo "-- cleanup: what t.after() is for"
# A hang with the cleanup intact must end and leave nothing; the same hang with the
# cleanup removed must leave a child (and the run itself never ends).
run "no timeout, cleanup kept" $RS '      timeout: options.timeoutMs,' ''
run "no timeout, cleanup removed" $RS '      timeout: options.timeoutMs,' '' \
  $T2 '      if (!done && child.pid !== undefined) process.kill(child.pid, "SIGKILL");' ''
run "no killSignal, cleanup kept" $RT \
  '    killSignal: "SIGKILL", // a child may ignore SIGTERM (Section 4.9.3)' ''
run "no killSignal, cleanup removed" $RT \
  '    killSignal: "SIGKILL", // a child may ignore SIGTERM (Section 4.9.3)' '' \
  $T1 '        process.kill(Number(text), "SIGKILL");' '        void text;'
restore
echo "mutants: $total, killed: $((total - survived)), survived: $survived"
for n in "${names[@]}"; do echo "  survivor: $n"; done
echo "runs that left a process behind (killed by pid): $leaks"
ok=yes
for f in $FILES; do cmp -s $BK/$(basename $f) $f || ok=no; done
[ $ok = yes ] && echo "after restore: all five files equal the originals"
if git rev-parse --git-dir >/dev/null 2>&1; then
  echo "git diff of the mutated files unchanged: \
$([ "$DIFF0" = "$(gitdiff)" ] && echo yes || echo NO)"
else echo "git diff: not a git tree"; fi
echo "processes left now: $(pgrep -fc "$STRICT")"
