# Sourced by variants.sh and mutants.sh: make_copy builds the throwaway copy of acme-orders
# with the prototype overlaid (as apply-and-run.sh does) and sets T; build compiles api-nest
# without type checks; run_tests FILE... runs the named compiled test files under timeout.
make_copy() {
  HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  ROOT=$(cd "$HERE/../../../.." && pwd)
  source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
  OWN=""
  if [ -z "${NM:-}" ]; then NM=$(bash "$ROOT/examples/5.8/plan-probes/install-scratch.sh"); OWN=$NM; fi
  T=$(mktemp -d)
  trap 'rm -rf "$T"; [ -z "$OWN" ] || rm -rf "$OWN"' EXIT
  for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
  rm -rf "$T/api-nest/dist"
  cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
  ln -s "$NM/node_modules" "$T/node_modules"
  (cd "$HERE" && find . -name '*.mts.txt') | while read -r f; do
    mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
  done
}
build() { (cd "$T" && rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck); }
# prints "<tests> <pass> <fail>" over the named test files (basenames without .test.mjs)
run_tests() {
  local files=() f
  for f in "$@"; do files+=("api-nest/dist/api-nest/test/$f.test.mjs"); done
  (cd "$T" && timeout -k 5 "${TMO:-180}" node --test --test-timeout=30000 "${files[@]}" 2>&1 \
    | tee "$T/last.log" | grep -E '^ℹ (tests|pass|fail)' | tr '\n' ' ' | sed 's/ℹ //g'; echo)
  grep -E "^✖ " "$T/last.log" | grep -v "failing tests" | sort -u | head -${SHOW:-8} | sed 's/ ([0-9.]*ms)//'
}
