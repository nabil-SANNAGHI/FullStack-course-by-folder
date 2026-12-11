#!/usr/bin/env bash
# file: examples/3.6/clinic-app/clinic-lib.sh
# Shared helpers for the probe-*.sh scripts of Section 3.6.12 (source this file).
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1
PORT=3200
BASE=http://localhost:$PORT
LOG=$(mktemp)

start() { # start: a fresh `next start` with an empty store
  npx next start -p $PORT >"$LOG" 2>&1 &
  until curl -s -o /dev/null "$BASE/api/state"; do sleep 0.3; done
}
stop() { pkill -f next-server; sleep 1; }
trap 'pkill -f next-server; true' EXIT

# actionid <path> <form id> [cookie]: the hidden Action ID field name of one form
actionid() {
  curl -s ${3:+-H "Cookie: $3"} "$BASE$1" | grep -o "<form id=\"$2\"[^>]*>.\{0,160\}" |
    grep -o '[$]ACTION_ID_[0-9a-f]*' | head -1
}
# say <line>: print a "$ " line exactly as the reader would type it
say() { # extra arguments continue the command on indented lines
  printf '$ %s' "$1"; shift
  for part in "$@"; do printf ' \\\n    %s' "$part"; done
  printf '\n'
}
# state: the server's own view of the data (ground truth)
state() { say "curl -s localhost:$PORT/api/state"; curl -s "$BASE/api/state"; echo; }
