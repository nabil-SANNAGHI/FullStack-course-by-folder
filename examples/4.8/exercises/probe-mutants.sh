#!/usr/bin/env bash
# file: examples/4.8/exercises/probe-mutants.sh
# Usage (repository root): bash examples/4.8/exercises/probe-mutants.sh
# Section 4.8.14: one deliberate bug at a time in a solution; its check must fail (a
# mutant that passes is a SURVIVOR: the check is too weak). The solution files are
# copied aside and restored on exit; every check runs under timeout 60 with SOLUTION=1.
cd "$(dirname "$0")/../../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=examples/4.8/solutions
E=examples/4.8/exercises
BK=$(mktemp -d)
declare -A FILE=(
  [layers]=$S/ex-layers/layers.mts [url]=$S/ex-url/url.mts
  [sample]=$S/ex-sample/sample.mts [fserr]=$S/ex-fserr/fs-error.mts
  [bounded]=$S/ex-bounded/bounded.mts [main]=$S/ex-main/main.mts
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
  if [ "$ex" = main ]; then
    SOLUTION=1 timeout 60 bash $E/ex-main/check-main.sh > "$BK/out.txt" 2>&1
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
    grep -m1 '^FAIL ' "$BK/out.txt" | sed 's/^/           first: /'
  else
    echo "SURVIVED [$ex] $label"
  fi
}

echo '$ bash examples/4.8/exercises/probe-mutants.sh'
# ex-layers
run layers "flags ignored" $'    ["flag", flags],\n' ''
run layers "env above flags" $'    ["env", env],\n    ["flag", flags],' \
  $'    ["flag", flags],\n    ["env", env],'
run layers "file above env" $'    ["file", parseEnv(fileText)],\n    ["env", env],' \
  $'    ["env", env],\n    ["file", parseEnv(fileText)],'
run layers "undefined overrides" 'if (value === undefined) continue;' ''
run layers "empty string skipped" 'value === undefined' '!value'
run layers "source keeps first layer" 'source[name] = layer;' 'source[name] ??= layer;'
run layers "values left in the input" 'const values: Record<string, string> = {};' \
  'const values = env as Record<string, string>;'
# ex-url
run url "user name kept" 'url.username = "";' ''
run url "password kept" 'url.password = "";' ''
run url "name test case-sensitive" 'api[-_]?key/i;' 'api[-_]?key/;'
run url "regex with g flag" 'api[-_]?key/i;' 'api[-_]?key/gi;'
run url "every value redacted" 'SECRET_NAME.test(name) ? REDACTED : value' 'REDACTED'
run url "value tested, not name" 'SECRET_NAME.test(name)' 'SECRET_NAME.test(value)'
run url "invalid text echoed" 'return "[invalid url]";' 'return text;'
run url "invalid text throws" 'return "[invalid url]";' 'throw new Error(text);'
run url "fragment dropped" 'url.search = query.toString();' \
  $'url.search = query.toString();\n  url.hash = "";'
run url "query dropped" 'url.search = query.toString();' 'url.search = "";'
# ex-sample
run sample "warn sampled" 'warn: (msg, fields) => write("warn", msg, fields),' \
  'warn: sample("info"),'
run sample "error sampled" 'error: (msg, fields) => write("error", msg, fields),' \
  'error: sample("info"),'
run sample "first line dropped" 'seen % everyN === 0' 'seen % everyN === everyN - 1'
run sample "count not reset" $'    dropped = 0;\n  }' '  }'
run sample "dropped always present" 'dropped > 0 ? { ...fields, dropped } : fields' \
  '{ ...fields, dropped }'
run sample "drops not counted" 'else dropped += 1;' 'else dropped += 0;'
run sample "1.5 accepted" '!Number.isInteger(everyN) || ' ''
run sample "caller's fields changed" \
  'logger[level](msg, dropped > 0 ? { ...fields, dropped } : fields);' \
  $'if (dropped > 0) fields["dropped"] = dropped;\n    logger[level](msg, fields);'
run sample "debug sent as info" 'debug: sample("debug"),' 'debug: sample("info"),'
# ex-fserr
run fserr "ENOENT is a 500" 'status: 404,' 'status: 500,'
run fserr "ENOENT not operational" $'the disk\n      operational: true,' \
  $'the disk\n      operational: false,'
run fserr "ENOENT message is the original" 'message: "not found",' \
  'message: String(error),'
run fserr "ENOSPC unmapped" ' || fsCode === "ENOSPC"' ''
run fserr "EACCES unmapped" 'fsCode === "EACCES" || ' ''
run fserr "cause dropped everywhere" 'super(init.message, { cause: init.cause });' \
  'super(init.message);'
run fserr "cause dropped for a disk fault" \
  $'message: "",\n      operational: true,\n      cause: error,' \
  $'message: "",\n      operational: true,\n      cause: undefined,'
run fserr "disk fault tells the message" \
  $'"STORAGE_FAILED",\n      message: "",' \
  $'"STORAGE_FAILED",\n      message: String(error),'
run fserr "unknown code operational" $'message: "",\n    operational: false,' \
  $'message: "",\n    operational: true,'
run fserr "reads the text, not the code" \
  'Error.isError(error) && "code" in error ? error.code' \
  'String(error).includes("ENOENT") ? "ENOENT"'
run fserr "null or string breaks it" 'Error.isError(error) && "code" in error' \
  '"code" in (error as object)'
# ex-bounded
run bounded "exact fit refused" $'if (queued + item.bytes > maxBytes) {\n      dropped' \
  $'if (queued + item.bytes >= maxBytes) {\n      dropped'
run bounded "dropped line not counted" $'      dropped += 1;\n      return;' \
  '      return;'
run bounded "evicted line not counted" $'    dropped += 1;\n    return true;' \
  '    return true;'
run bounded "no summary" 'if (dropped === 0) return undefined;' 'return undefined;'
run bounded "summary is info" 'level: "warn", msg: "log' 'level: "info", msg: "log'
run bounded "warn never evicts" '!item.low && queued' 'false && queued'
run bounded "evicts any level" 'queue.findIndex((q) => q.low);' \
  'queue.length > 0 ? 0 : -1;'
run bounded "evicts the newest" 'queue.findIndex((q) => q.low);' \
  'queue.findLastIndex((q) => q.low);'
run bounded "unreadable level kept" 'let low = true;' 'let low = false;'
run bounded "idle line limited" 'queue.push(item); // idle' 'admit(item); // idle'
run bounded "queued bytes never freed" '      queued -= head.bytes;' ''
run bounded "bytes counted as characters" 'Buffer.byteLength(line)' 'line.length'
run bounded "rejection stops the queue" 'result.catch(() => {}).then(pump);' \
  'result.then(pump);'
run bounded "sync throw escapes" $'    } catch {\n        // a broken' \
  $'    } catch (error) {\n        throw error;\n        // a broken'
run bounded "never idle again" $'\n    busy = false;\n' $'\n'
# ex-main
run main "process.exit after flush" '    await logger.flush(); //' \
  $'    await logger.flush();\n    process.exit(process.exitCode); //'
run main "no flush" 'await logger.flush();' ''
run main "flush not awaited" 'await logger.flush();' 'void logger.flush();'
run main "ConfigError is 1" 'error instanceof ConfigError ? EXIT_CONFIG : EXIT_FAILURE' \
  'EXIT_FAILURE'
run main "everything is 2" 'error instanceof ConfigError ? EXIT_CONFIG : EXIT_FAILURE' \
  'EXIT_CONFIG'
run main "logged twice" '    logger.error("main failed", { error });' \
  $'    logger.error("main failed", { error });\n    logger.error("again", { error });'
run main "synchronous throw escapes" $'  try {\n    await main();' \
  $'  const pending = main();\n  try {\n    await pending;'
run main "error rethrown" '    await logger.flush(); //' \
  $'    await logger.flush();\n    throw error; //'
run main "success logged" 'await main(); //' $'await main();\n    logger.error("ran"); //'
restore
same=true
for k in "${!FILE[@]}"; do cmp -s "$BK/$k" "${FILE[$k]}" || same=false; done
echo "mutants: $total run, $killed killed, $((total - killed)) survived"
for ex in layers url sample fserr bounded main; do
  echo "  ex-$ex: ${dead[$ex]:-0} of ${ran[$ex]:-0} mutants killed"
done
$same && echo "after restore: the six solution files equal the originals"
