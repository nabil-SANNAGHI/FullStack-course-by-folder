#!/usr/bin/env bash
# file: examples/3.9/image-app/probe-allow.sh
# Usage: bash examples/3.9/image-app/probe-allow.sh [case]   (no case: run all cases)
# Cases: refusals local remote localip
# Section 3.9.7: which URLs the optimizer refuses. curl only; no browser. The
# fixture image server (local-image-server.mjs) binds 127.0.0.1:3387 and serves one
# file. The exit trap stops both servers by process group and restores the fixture.
set -u
set -o pipefail
cd "$(dirname "$0")"
source ../probe-lib.sh
PORT=3386
IMG_PGID=
stop_img() { [ -n "$IMG_PGID" ] && kill -- "-$IMG_PGID" 2>/dev/null; IMG_PGID=; return 0; }
trap 'stop_next; stop_img; rm -rf app/shop server.log .next out.bin
  cp variants/config-default.ts next.config.ts' EXIT

reset() { stop_next; stop_img; rm -rf .next app/shop server.log; mkdir app/shop
  cp variants/config-default.ts next.config.ts; }
run() { echo "\$ $*"; "$@"; }
show() { echo "\$ $1"; eval "$1"; }
cfg() {  # cfg <variant>: place the config, build, start
  run cp "variants/config-$1.ts" next.config.ts
  build_quiet; start_next "$PORT"
}
start_img() {
  if curl -s -o /dev/null --max-time 1 http://127.0.0.1:3387/tea.jpg; then
    echo "port 3387 is already in use" >&2; exit 1
  fi
  setsid node local-image-server.mjs >/dev/null 2>&1 &
  IMG_PGID=$!
  wait_for http://127.0.0.1:3387/tea.jpg 20
}
source ./ask.sh
ask_show() {  # ask_show <query>: print the call the reader types, then run it
  echo "\$ ask '$1'"; ask "$1"; }
P='url=%2Fproducts%2Ftea-01.jpg'
R='url=http%3A%2F%2F127.0.0.1%3A3387%2Ftea.jpg'

case_refusals() {
  cfg default
  show "source ask.sh"
  ask_show "$P&w=640&q=75"
  ask_show "$P&w=640&q=80"
  ask_show "$P&w=700&q=75"
  ask_show "$P&w=640"
  ask_show "$P&w=3840&q=75"
  ask_show "url=%2Fproducts%2Ftea-01.jpg%3Fv%3D2&w=640&q=75"
  ask_show "url=%2Fproducts%2Fnope.jpg&w=640&q=75"
  ask_show "url=%2Ffavicon.ico&w=640&q=75"
}
case_local() {
  cfg local
  ask_show "$P&w=640&q=75"
  ask_show "$P&w=640&q=60"
  ask_show "$P&w=640&q=80"
  ask_show "url=%2Ffavicon.ico&w=640&q=75"
  ask_show "url=%2Fproducts%2Ftea-01.jpg%3Fv%3D2&w=640&q=75"
}
case_remote() {
  cfg default
  ask_show "url=https%3A%2F%2Fexample.com%2Fa.jpg&w=640&q=75"
  stop_next; rm -rf .next
  run cp variants/page-remote.tsx app/shop/page.tsx
  build_quiet; start_next "$PORT"
  show "curl -s localhost:$PORT/shop | node summarize-img.mts"
  show "curl -s localhost:$PORT/shop | grep -o 'url=[^&]*' | sort -u"
  ask_show "url=https%3A%2F%2Fimages.example.com%2Ftea.jpg&w=384&q=75"
}
case_localip() {
  start_img
  show "curl -s -o /dev/null -w '%{http_code} %{content_type}\\n' http://127.0.0.1:3387/tea.jpg"
  show "curl -s -o /dev/null -w '%{http_code}\\n' http://127.0.0.1:3387/other.jpg"
  echo "-- dangerouslyAllowLocalIP not set (false)"
  cfg remote
  ask_show "$R&w=640&q=75"
  ask_show "url=https%3A%2F%2Fexample.com%2Fa.jpg&w=640&q=75"
  echo "-- dangerouslyAllowLocalIP: true"
  stop_next; rm -rf .next
  cfg remote-ip
  ask_show "$R&w=640&q=75"
  ask_show "url=https%3A%2F%2Fexample.com%2Fa.jpg&w=640&q=75"
}

if [ $# -gt 0 ]; then cases=("$@"); else cases=(refusals local remote localip); fi
for c in "${cases[@]}"; do
  reset
  echo "== $c =="
  "case_$c"
  echo
done
