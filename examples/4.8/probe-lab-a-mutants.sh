#!/usr/bin/env bash
# file: examples/4.8/probe-lab-a-mutants.sh
# Mutants of the Lab A files (Section 4.8.11): one deliberate bug each; the two test
# files must fail, or the mutant is listed as a survivor. A mutant that hangs is ended
# by `timeout` (exit 124) and the script checks that no test process is left behind.
# Run from the repository root; it changes into acme-orders/. The originals are copied
# aside and restored on exit.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
CFG=server/src/config.mts
LOG=server/src/log/logger.mts
BK=$(mktemp -d)
cp $CFG $BK/config.mts && cp $LOG $BK/logger.mts
restore() { cp $BK/config.mts $CFG; cp $BK/logger.mts $LOG; }
trap 'restore; rm -rf "$BK"' EXIT
total=0; survived=0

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
run() { # label, then (file, old, new) triples
  local label=$1; shift
  restore
  while [ $# -ge 3 ]; do mutate "$1" "$2" "$3" || { echo "BAD PATTERN: $label"; return; }
    shift 3; done
  timeout -k 5 100 node --test server/test/config.test.mts server/test/logger.test.mts \
    > $BK/out.txt 2>&1
  local code=$?
  local failed cancelled
  failed=$(grep -E '^ℹ fail ' $BK/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $BK/out.txt | grep -oE '[0-9]+$')
  total=$((total + 1))
  if [ $code -eq 124 ] || [ $code -eq 137 ]; then
    echo "killed (hung, ended by timeout, exit $code): $label"
  elif [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ]; then
    echo "killed (${failed:-0} failed, ${cancelled:-0} cancelled): $label"
  else
    survived=$((survived + 1)); echo "SURVIVED: $label"
  fi
}

echo '$ bash examples/4.8/probe-lab-a-mutants.sh'
echo "-- config.mts"
run "result not frozen" $CFG 'return Object.freeze(result.data);' 'return result.data;'
run "PORT default 3000" $CFG '.default(3671)' '.default(3000)'
run "DATA_DIR default changed" $CFG '.default(".dev-orders")' '.default("orders")'
run "KEEP_ALIVE default 6000" $CFG '.default(5_000)' '.default(6_000)'
run "LOG_LEVEL default debug" $CFG '.default("info")' '.default("debug")'
run "numbers read with Number only" $CFG \
  'z.string().regex(/^\d+$/).transform(Number)' 'z.string().transform(Number)'
run "digit regex not anchored" $CFG '/^\d+$/' '/\d+/'
run "PORT max 65536" $CFG 'PORT: limit(1, 65_535)' 'PORT: limit(1, 65_536)'
run "PORT min 0" $CFG 'PORT: limit(1, 65_535)' 'PORT: limit(0, 65_535)'
run "body limit max one over" $CFG 'limit(1, 10_485_760)' 'limit(1, 10_485_761)'
run "timeout max one over" $CFG 'const HOUR_MS = 3_600_000;' 'const HOUR_MS = 3_600_001;'
run "names replaced by messages" $CFG 'String(issue.path[0])' 'issue.message'
run "ConfigError carries the value" $CFG 'String(issue.path[0])' \
  '`${String(issue.path[0])}=${String(env[String(issue.path[0])])}`'
MERGED='{ ...parseEnv(fileText), ...Object.fromEntries(set) }'
run "file beats environment" $CFG "$MERGED" \
  '{ ...Object.fromEntries(set), ...parseEnv(fileText) }'
run "file ignored" $CFG "$MERGED" '{ ...Object.fromEntries(set) }'
run "secret has a default" $CFG 'API_TOKEN: z.string().min(20),' \
  'API_TOKEN: z.string().min(20).default("x".repeat(20)),'
run "secret minimum 1" $CFG 'z.string().min(20)' 'z.string().min(1)'
run "secret minimum 19" $CFG 'z.string().min(20)' 'z.string().min(19)'
run "LOG_LEVEL accepts any text" $CFG 'z.enum(["debug", "info", "warn", "error"])' \
  'z.string()'
run "an undefined variable hides the file's value" $CFG \
  '.filter(([, value]) => value !== undefined)' '.filter(() => true)'
run "DATA_DIR may be empty" $CFG 'z.string().min(1).default(".dev-orders")' \
  'z.string().default(".dev-orders")'
run "schema strict about extra variables" $CFG 'z.object({' 'z.strictObject({'
run "describeConfig shows secrets" $CFG \
  'secrets.includes(name) ? "[redacted]" : value' 'value'
run "SECRET_NAMES empty" $CFG '["API_TOKEN"] as const' '[] as const'
echo "-- logger.mts"
run "level gate removed" $LOG \
  'if (!enabled(l)) return; // dropped before any field is read' ''
run "level gate > not >=" $LOG 'LEVELS[l] >= LEVELS[level]' \
  'LEVELS[l] > LEVELS[level]'
run "error ranks as warn" $LOG 'warn: 30, error: 40' 'warn: 30, error: 30'
run "default level debug" $LOG 'level = "info"' 'level = "debug"'
run "gate after the fields are read" $LOG \
  'if (!enabled(l)) return; // dropped before any field is read' \
  'Object.values(fields); if (!enabled(l)) return;'
run "isLevelEnabled always true" $LOG 'isLevelEnabled: enabled' \
  'isLevelEnabled: () => true'
run "context lookup removed" $LOG 'getContext()?.requestId' 'undefined'
run "a field beats the context's request id" $LOG \
  '{ ...head, ...extra, ...ids, ...head }' '{ ...head, ...ids, ...extra, ...head }'
run "redaction removed" $LOG 'redact({ ...base, ...fields }) as Fields' \
  '{ ...base, ...fields }'
run "base fields not redacted" $LOG 'redact({ ...base, ...fields }) as Fields' \
  '{ ...base, ...(redact(fields) as Fields) }'
DENY='/authorization|cookie|password|secret|token|api[-_]?key/i'
run "no authorization in the deny-list" $LOG "$DENY" \
  '/cookie|password|secret|token|api[-_]?key/i'
run "no cookie in the deny-list" $LOG "$DENY" \
  '/authorization|password|secret|token|api[-_]?key/i'
run "no password in the deny-list" $LOG "$DENY" \
  '/authorization|cookie|secret|token|api[-_]?key/i'
run "no secret in the deny-list" $LOG "$DENY" \
  '/authorization|cookie|password|token|api[-_]?key/i'
run "no token in the deny-list" $LOG "$DENY" \
  '/authorization|cookie|password|secret|api[-_]?key/i'
run "no api key in the deny-list" $LOG "$DENY" \
  '/authorization|cookie|password|secret|token/i'
run "deny-list case sensitive" $LOG "$DENY" \
  '/authorization|cookie|password|secret|token|api[-_]?key/'
run "api-key separator required" $LOG "$DENY" \
  '/authorization|cookie|password|secret|token|api[-_]key/i'
run "arrays not walked as arrays" $LOG 'Array.isArray(value)' 'false'
run "depth cap removed" $LOG 'if (depth === 0) return "[depth]";' ''
run "depth cap 7 instead of 6" $LOG 'depth = 6' 'depth = 7'
run "depth cap 5 instead of 6" $LOG 'depth = 6' 'depth = 5'
run "cycle guard removed" $LOG 'if (seen.has(value)) return "[circular]";' ''
run "shared object marked circular" $LOG 'seen.delete(value);' ''
run "toJSON ignored" $LOG \
  'if ("toJSON" in value && typeof value.toJSON === "function") {' \
  'if (false) {'
run "Error not serialized" $LOG \
  'if (Error.isError(value)) return redact(serializeError(value), depth, seen);' ''
run "cause chain dropped" $LOG 'if (Error.isError(error.cause) && depth > 1) {' \
  'if (false) {'
run "cause chain four deep" $LOG 'error.cause) && depth > 1' \
  'error.cause) && depth > 0'
run "a cause that is not an Error is followed" $LOG \
  'Error.isError(error.cause) && depth > 1' 'error.cause !== undefined && depth > 1'
run "code dropped" $LOG 'if ("code" in error) out.code = error.code;' ''
run "stack dropped" $LOG 'if (error.stack !== undefined) out.stack = error.stack;' ''
run "fallback line throws" $LOG \
  'line = JSON.stringify({ ...head, level: "error", logError: "unserializable" });' \
  'throw new Error("fallback");'
run "fallback keeps the original level" $LOG 'level: "error", logError' 'logError'
run "fields may override time, level, msg" $LOG '...ids, ...head }' '...ids }'
run "child drops the parent's fields" $LOG \
  'build(options, { ...base, ...fields }, pending)' 'build(options, fields, pending)'
run "the parent's field beats the child's" $LOG \
  'child: (fields) => build(options, { ...base, ...fields }, pending)' \
  'child: (fields) => build(options, { ...fields, ...base }, pending)'
run "child has its own pending set" $LOG \
  'build(options, { ...base, ...fields }, pending)' \
  'build(options, { ...base, ...fields }, new Set())'
run "sink exception escapes" $LOG \
  $'} catch {\n      // a broken sink must not break the request\n    }' \
  $'} finally {\n    }'
run "sink rejection not caught" $LOG $'.catch(() => {})\n        .finally' '.finally'
run "flush resolves at once" $LOG \
  'while (pending.size > 0) await Promise.all([...pending]);' ''
run "flush waits once, no re-check" $LOG 'while (pending.size > 0)' \
  'if (pending.size > 0)'
run "flush never resolves" $LOG 'await Promise.all([...pending]);' \
  'await new Promise(() => {});'
run "finished writes never removed (hang)" $LOG \
  '.finally(() => pending.delete(settled));' \
  '.finally(() => {});'
run "stdoutSink without newline" $LOG '`${line}\n`' 'line'
run "stdoutSink resolves before the callback" $LOG \
  'out.write(`${line}\n`, () => resolve());' \
  'out.write(`${line}\n`, () => {}); resolve();'
run "stdoutSink defaults to stderr" $LOG 'out: TextOut = process.stdout' \
  'out: TextOut = process.stderr'
run "default clock is fixed" $LOG 'clock = () => new Date()' 'clock = () => new Date(0)'
run "silentLogger prints to stderr" $LOG 'createLogger({ sink: () => {} })' \
  'createLogger({ sink: (line) => process.stderr.write(line) })'
restore
echo "mutants: $total, killed: $((total - survived)), survived: $survived"
cmp -s $BK/config.mts $CFG && cmp -s $BK/logger.mts $LOG \
  && echo "after restore: both source files equal the originals"
echo "test processes left: $(pgrep -fc 'server/test/(config|logger)')"
