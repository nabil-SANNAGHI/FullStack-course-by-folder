#!/usr/bin/env bash
# file: examples/3.11/probe-cache.sh
# Usage (repository root): bash examples/3.11/probe-cache.sh
# Section 3.11.8: where "use cache" results live. cacheMaxMemorySize 0 / 1024 / default,
# a file-based cacheHandlers.default shared by two instances, the default handler in two
# instances, and a handler for "remote" only. Ports 3510 (one instance), 3511 and 3512
# (two instances). next.config.ts and the probe routes are restored/removed on exit.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants/cache
orig=$(mktemp -d)
cp next.config.ts "$orig/"
export CACHE_DIR="$here/deploy-app/.cache-files"
PGIDS=""
stop_all() {
  for g in $PGIDS; do kill -- "-$g" 2>/dev/null; done
  PGIDS=""
}
reset() {
  stop_all
  rm -rf app/api/stamp app/api/stamp-remote app/api/revalidate server*.log build.log \
    .next "$CACHE_DIR"
  cp "$orig/next.config.ts" next.config.ts
}
restore() { reset; rm -rf "$orig"; }
trap restore EXIT
need_install
for p in 3510 3511 3512; do free_port $p; done

# up <port> <log>: start one instance in its own process group.
up() {
  setsid node node_modules/next/dist/bin/next start -p "$1" >"$2" 2>&1 &
  PGIDS="$PGIDS $!"
  wait_for "http://localhost:$1/api/health"
}
get() { curl -s --max-time 20 "http://localhost:$1$2"; }
json() { sed 's/[{}"]//g; s/,/  /g' ; }
stamp() { get "$1" "${2:-/api/stamp}" | json; }
revalidate() { curl -s -o /dev/null -X POST --max-time 20 "http://localhost:$1/api/revalidate"; }
handler_lines() { grep -h '^\[handler' "$@" | sed 's/^\[handler [0-9]*\] //'; }

# build <config name> <route dir>: fresh build of one variant; log kept in build.log.
build() {
  reset
  cp "$V/cfg-$1.ts" next.config.ts
  mkdir -p app/api/revalidate "app/api/$2"
  cp "$V/revalidate/route.ts" app/api/revalidate/route.ts
  cp "$V/$2/route.ts" "app/api/$2/route.ts"
  if ! timeout 600 npm run build >build.log 2>&1; then
    sed 's/\x1b\[[0-9;]*m//g' build.log | tail -30 >&2
    exit 1
  fi
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"

for c in zero k1 def; do
  case $c in
    zero) echo; echo "## cacheMaxMemorySize: 0, three requests" ;;
    k1) echo; echo "## cacheMaxMemorySize: 1024, three requests" ;;
    def) echo; echo "## cacheMaxMemorySize: 50 * 1024 * 1024 (default), three requests" ;;
  esac
  build $c stamp
  up 3510 server.log
  for i in 1 2 3; do echo "request $i: $(stamp 3510)"; done
  if [ $c = def ]; then
    echo; echo "## default handler, two instances A (3510) and B (3511)"
    up 3511 server-b.log
    echo "A: $(stamp 3510)"; echo "B: $(stamp 3511)"
    echo "POST /api/revalidate on A"; revalidate 3510
    echo "A: $(stamp 3510)"; echo "B: $(stamp 3511)"
  fi
done

echo; echo "## file handler, build log (handler lines only)"
build file stamp
handler_lines build.log
echo; echo "## file handler, one instance, then revalidate"
up 3510 server.log
echo "request 1: $(stamp 3510)"
echo "request 2: $(stamp 3510)"
echo "POST /api/revalidate"; revalidate 3510
echo "request 3: $(stamp 3510)"
echo "request 4: $(stamp 3510)"
echo "(handler lines at run time)"
handler_lines server.log
stop_all
rm -rf "$CACHE_DIR"

echo; echo "## file handler shared by two instances A (3511) and B (3512)"
up 3511 server.log
up 3512 server-b.log
echo "A: $(stamp 3511)"; echo "B: $(stamp 3512)"
echo "A: $(stamp 3511)"; echo "B: $(stamp 3512)"
echo "POST /api/revalidate on A"; revalidate 3511
echo "A: $(stamp 3511)"; echo "B: $(stamp 3512)"
echo "files in the shared directory: $(ls "$CACHE_DIR" | grep -vc tags.json) entries"
stop_all

echo; echo "## handler for remote only: local (use cache) and remote (use cache: remote)"
build remote stamp-remote
up 3511 server.log
up 3512 server-b.log
echo "A: $(stamp 3511 /api/stamp-remote)"
echo "B: $(stamp 3512 /api/stamp-remote)"
echo "A: $(stamp 3511 /api/stamp-remote)"
echo "B: $(stamp 3512 /api/stamp-remote)"
