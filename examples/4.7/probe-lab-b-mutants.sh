#!/usr/bin/env bash
# file: examples/4.7/probe-lab-b-mutants.sh
# Mutants of api-client.mts: one deliberate bug each; its test file must fail.
# Run from the repository root; it changes into acme-orders/. The original is copied
# aside and restored on exit.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
SRC=server/src/http/api-client.mts
BK=$(mktemp -d)
cp $SRC $BK/api-client.mts
restore() { cp $BK/api-client.mts $SRC; }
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
run() { # label, old, new
  restore
  echo "== $1"
  mutate $SRC "$2" "$3" || return
  timeout -k 5 150 node --test server/test/api-client.test.mts > $BK/out.txt 2>&1
  grep -E '^ℹ (pass|fail|cancelled) ' $BK/out.txt | tr '\n' ' '; echo
  grep -E '^✖ ' $BK/out.txt | grep -v 'failing tests' | sed -E 's/ \([0-9.]+ms\)//' \
    | sort -u | sed 's/^/   /'
}

echo '$ bash examples/4.7/probe-lab-b-mutants.sh'
run "AbortSignal.any replaced by the deadline alone" \
  'caller === undefined ? deadline : AbortSignal.any([deadline, caller])' 'deadline'
run "per-try deadline removed" \
  'AbortSignal.timeout(timeoutMs)' 'new AbortController().signal'
run "a 400 made retryable" \
  'throw new ValidationError(`server answered ${res.status}`)' \
  'throw unavailable(`server answered ${res.status}`, text)'
run "network failures not retryable" \
  'new AppError("SUPPLIER_UNAVAILABLE", message, { cause, retryable: true })' \
  'new AppError("SUPPLIER_UNAVAILABLE", message, { cause, retryable: false })'
run "caller's abort wrapped as a failure" \
  'if (caller?.aborted === true) throw error; // the caller left: not a failure' ''
run "request id header not sent" \
  'if (requestId !== undefined) headers.set("x-request-id", requestId);' ''
run "reply body read only for a 2xx" \
  'const text = await res.text();' 'const text = res.ok ? await res.text() : "";'
run "ref not URL-encoded" 'encodeURIComponent(ref)' 'ref'
run "404 answered with an error" \
  'if (res.status === 404) return undefined;' ''
run "per-try deadline 1000 times too long" \
  'AbortSignal.timeout(timeoutMs)' 'AbortSignal.timeout(timeoutMs * 1000)'
run "a plain 500 not retried" 'res.status >= 500' 'res.status > 500'
run "caller's abort not checked while reading the body" \
  'if (error instanceof AppError || caller?.aborted === true) throw error;' \
  'if (error instanceof AppError) throw error;'
run "content-type dropped from the POST" \
  'headers: { "content-type": "application/json" },' 'headers: {},'
run "method POST sent as PUT" 'method: "POST",' 'method: "PUT",'
run "signal not passed to retry" 'maxDelayMs: 1_000, signal });' 'maxDelayMs: 1_000 });'
run "maxDelayMs 1,000 raised to 1,000,000" 'maxDelayMs: 1_000,' 'maxDelayMs: 1_000_000,'
restore
cmp -s $BK/api-client.mts $SRC \
  && echo "after restore: the source file equals the original"
