#!/usr/bin/env bash
# file: examples/3.11/probe-trace.sh
# Usage (repository root): bash examples/3.11/probe-trace.sh
# Section 3.11.2: what output file tracing keeps. Three route variants read a data file
# (a literal path, a templated path, a computed path); a fourth build adds
# outputFileTracingExcludes. Files are copied in with explicit cp lines and restored on
# exit. Builds only: no server is started, so no port is used.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants
orig=$(mktemp -d)
cp next.config.ts "$orig/next.config.ts"
restore() {
  cp "$orig/next.config.ts" next.config.ts
  rm -rf app/api/terms data .next "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
# build_full: npm run build; print the Turbopack warning block, if any, then exit status.
build_full() {
  need_install
  local out
  out=$(mktemp)
  rm -rf .next
  timeout 600 npm run build >"$out" 2>&1 || { echo "build failed"; tail -20 "$out"; exit 1; }
  sed 's/\x1b\[[0-9;]*m//g' "$out" | sed -n '/Turbopack build encountered/,/^$/p'
  echo "build: passed"
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
show "cp $V/standalone/next.config.ts next.config.ts"
show "cp -r $V/data data"
show "mkdir -p app/api/terms"
show "cp $V/trace-literal/route.ts app/api/terms/route.ts"
build_full
echo '$ node trace-reader.mjs .next/next-server.js.nft.json'
node trace-reader.mjs .next/next-server.js.nft.json
T=.next/server/app/api/terms/route.js.nft.json
show "node trace-reader.mjs $T .next/standalone"
for v in trace-dir trace-dynamic; do
  show "cp $V/$v/route.ts app/api/terms/route.ts"
  build_full
  show "node trace-reader.mjs $T .next/standalone"
done
show "cp $V/trace-exclude/next.config.ts next.config.ts"
build_full
show "node trace-reader.mjs $T .next/standalone"
