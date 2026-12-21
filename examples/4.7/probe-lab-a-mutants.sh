#!/usr/bin/env bash
# file: examples/4.7/probe-lab-a-mutants.sh
# Mutants of the Lab A files: one deliberate bug each; the two test files must fail.
# Run from acme-orders/. The originals are copied aside and restored on exit.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
BODY=server/src/http/body.mts
HTTP=server/src/http/http-server.mts
BK=$(mktemp -d)
cp $BODY $BK/body.mts && cp $HTTP $BK/http-server.mts
restore() { cp $BK/body.mts $BODY; cp $BK/http-server.mts $HTTP; }
trap 'restore; rm -rf "$BK"' EXIT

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
run() { # label, file, old, new
  restore
  echo "== $1"
  mutate "$2" "$3" "$4" || return
  timeout 150 node --test server/test/body.test.mts server/test/http-server.test.mts \
    > $BK/out.txt 2>&1
  grep -E '^ℹ (pass|fail|cancelled) ' $BK/out.txt | tr '\n' ' '; echo
  grep -E '^✖ ' $BK/out.txt | grep -v 'failing tests' | sed -E 's/ \([0-9.]+ms\)//' \
    | sort -u | sed 's/^/   /'
}

run "counted-bytes cap removed" $BODY 'if (size > limit) {' 'if (size > Infinity) {'
run "declared-length check removed" $BODY 'if (declared > limit) {' 'if (false) {'
run "withContext removed from the handler" $HTTP \
  'withContext({ requestId, tenantId }, () => {' '((fn: () => void) => fn())(() => {'
run "Connection: close removed from 413" $HTTP \
  'if (close) headers["connection"] = "close";' 'void close;'
run "connectionsCheckingInterval not passed" $HTTP \
  'connectionsCheckingInterval: options.checkIntervalMs ?? 30_000,' ''
run "any client request id accepted" $HTTP \
  'const SAFE_ID = /^[\w.-]{1,64}$/;' 'const SAFE_ID = /^.*$/;'
run "x-tenant-id ignored" $HTTP \
  'safe(req.headers["x-tenant-id"]) ?? "unknown"' '"unknown"'
run "location not encoded" $HTTP \
  '/orders/${encodeURIComponent(parsed.value.ref)}' '/orders/${parsed.value.ref}'
run "500 body carries the message" $HTTP \
  'send(res, 500, { error: { code: "INTERNAL" } });' \
  'send(res, 500, { error: { code: "INTERNAL", message: String(error) } });'
restore
git status --short $BODY $HTTP | sed 's/^/after restore: /'
