#!/usr/bin/env bash
# file: examples/4.7/probe-lab-a-mutants.sh
# Mutants of the Lab A files: one deliberate bug each; the two test files must fail.
# Run from the repository root; it changes into acme-orders/. The originals are copied
# aside and restored on exit.
cd "$(dirname "$0")/../../acme-orders" || exit 1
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
run() { # label, then (file, old, new) triples
  local label=$1; shift
  restore
  echo "== $label"
  while [ $# -ge 3 ]; do mutate "$1" "$2" "$3" || return; shift 3; done
  timeout -k 5 150 node --test server/test/body.test.mts \
    server/test/http-server.test.mts > $BK/out.txt 2>&1
  grep -E '^ℹ (pass|fail|cancelled) ' $BK/out.txt | tr '\n' ' '; echo
  grep -E '^✖ ' $BK/out.txt | grep -v 'failing tests' | sed -E 's/ \([0-9.]+ms\)//' \
    | sort -u | sed 's/^/   /'
}

echo '$ bash examples/4.7/probe-lab-a-mutants.sh'
run "counted-bytes cap removed" $BODY 'if (size > limit) {' 'if (size > Infinity) {'
run "declared-length check removed" $BODY 'if (declared > limit) {' 'if (false) {'
run "declared-length check as >=" $BODY \
  'if (declared > limit) {' 'if (declared >= limit) {'
run "withContext removed from the handler" $HTTP \
  'withContext({ requestId, tenantId }, () => {' '((fn: () => void) => fn())(() => {'
run "Connection: close removed from 413" $HTTP \
  'if (close) headers["connection"] = "close";' 'void close;'
run "Connection: close sent on every error" $HTTP \
  'error.status === 413);' 'true);'
run "connectionsCheckingInterval not passed" $HTTP \
  'connectionsCheckingInterval: options.checkIntervalMs ?? 30_000,' ''
run "requestTimeout and keepAliveTimeout ignored" \
  $HTTP 'options.requestTimeout ?? 300_000' '300_000' \
  $HTTP 'options.keepAliveTimeout ?? 5_000' '5_000'
run "export route renamed" $HTTP 'pathname === "/orders/export"' 'pathname === "/x"'
run "export piped with .pipe" $HTTP \
  'return pipeline(exportLines(), res);' 'return void exportLines().pipe(res);'
run "any client request id accepted" $HTTP \
  'const SAFE_ID = /^[\w.-]{1,64}$/;' 'const SAFE_ID = /^.*$/;'
run "request id length bound removed" $HTTP \
  'const SAFE_ID = /^[\w.-]{1,64}$/;' 'const SAFE_ID = /^[\w.-]{1,}$/;'
run "x-tenant-id ignored" $HTTP \
  'safe(req.headers["x-tenant-id"]) ?? "unknown"' '"unknown"'
run "location not encoded" $HTTP \
  '/orders/${encodeURIComponent(parsed.value.ref)}' '/orders/${parsed.value.ref}'
run "500 body carries the message" $HTTP \
  'send(res, 500, { error: { code: "INTERNAL" } });' \
  'send(res, 500, { error: { code: "INTERNAL", message: String(error) } });'
run "default bodyLimit removed" $HTTP 'bodyLimit = 1_048_576' 'bodyLimit = Infinity'
run "content-type dropped from replies" $HTTP \
  '{ "content-type": "application/json" };' '{};'
run "URIError branch never taken" $HTTP \
  'error instanceof URIError' 'error instanceof Date'
run "unparsable target answered 500" $HTTP \
  'throw new HttpError(400, "BAD_URL",' 'throw new HttpError(500, "BAD_URL",'
run "/health accepts any method" $HTTP \
  $'if (method !== "GET") return notAllowed(res, "GET");\n      return send(res, 200,' \
  $'return send(res, 200,'
restore
cmp -s $BK/body.mts $BODY && cmp -s $BK/http-server.mts $HTTP \
  && echo "after restore: both source files equal the originals"
