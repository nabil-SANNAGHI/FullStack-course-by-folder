#!/usr/bin/env bash
# file: examples/3.8/proxy-app/probe-tenant.sh
# Usage: bash examples/3.8/proxy-app/probe-tenant.sh
# Section 3.8.10: tenant resolution from the Host header and a path prefix, a forged
# x-tenant-id overwritten, and routing versus authorisation. Port 3290.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3290
URL=localhost:$PORT
trap 'stop_next; rm -rf proxy.ts server.log .next app/who app/api/tenant-data' EXIT

run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
# showp <command> <filter>: a long pipeline printed on two lines, as typed
showp() { echo "\$ $1 \\"; echo "> | $2"; eval "$1 | $2"; }
# data <host> [cookie args]: the handler call, printed on two lines as typed
data() {
  local h=$1; shift
  echo "\$ curl -s -H 'Host: $h.localhost:$PORT'${*:+ $*} \\"
  echo ">   $URL/api/tenant-data"
  curl -s -H "Host: $h.localhost:$PORT" "$@" "$URL/api/tenant-data"
  echo
}
SEEN='grep -o "tenant=[a-z]*" | uniq'
ACME="-H 'Host: acme.localhost:$PORT'"
GLOBEX="-H 'Host: globex.localhost:$PORT'"

stop_next
rm -rf proxy.ts server.log .next app/who app/api/tenant-data
echo "\$ bash examples/3.8/proxy-app/probe-tenant.sh"
run cp -r variants/pages/who app/who
run cp -r variants/api/tenant-data app/api/tenant-data
run cp variants/tenant-host.ts proxy.ts
build_quiet
start_next "$PORT"
showp "curl -s $ACME $URL/who" "$SEEN"
showp "curl -s $URL/t/globex/who" "$SEEN"
showp "curl -s $GLOBEX -b tenant=acme $URL/who" "$SEEN"
showp "curl -s -H 'x-tenant-id: globex' $ACME $URL/who" "$SEEN"
show "curl -s -o /dev/null -w '%{http_code}\n' $URL/t/globex/who"
echo "-- routing is not authorisation"
data acme -b session=tok-ana
data globex -b session=tok-ana
data globex
