#!/usr/bin/env bash
# file: examples/4.3/probe-lab-a-tests.sh
# Lab A (Section 4.3.9) after the decoder and integer-check changes: the six tests
# twice and the little-endian what-if. The baseline and full-suite counts (317, 323)
# are in probe-lab-a-output.txt, saved before the lab B files existed. Run from the
# repo root. Durations are removed so two runs
# can be compared with diff.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cd acme-orders || exit 1
CODEC=server/src/codec/order-frame.mts
TEST=server/test/order-frame.test.mts
SAVE=$(mktemp -d)
cp "$CODEC" "$SAVE/codec.mts"
cp "$TEST" "$SAVE/test.mts"
restore() {
  cp "$SAVE/codec.mts" "$CODEC"
  cp "$SAVE/test.mts" "$TEST"
  rm -rf "$SAVE"
}
trap restore EXIT
clean() { sed -E 's/ \([0-9.]+ms\)//; /^ℹ (duration_ms|suites|cancelled|skipped|todo)/d'; }
counts() { grep -E '^ℹ (tests|pass|fail) '; }

echo '== npm run typecheck'
timeout 300 npm run typecheck >/dev/null 2>&1
echo "exit $?"

for run in 1 2; do
  echo "== node --test server/test/order-frame.test.mts (run $run)"
  timeout 120 node --test server/test/order-frame.test.mts 2>&1 | clean
done

echo '== what-if: the header written little endian'
sed -i '0,/writeUInt32BE(bodySize/s//writeUInt32LE(bodySize/' "$CODEC"
timeout 120 node --test server/test/order-frame.test.mts 2>&1 | clean \
  | grep -E '^(✔|✖)|^ℹ (tests|pass|fail)'
