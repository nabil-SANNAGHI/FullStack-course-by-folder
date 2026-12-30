#!/usr/bin/env bash
# file: examples/5.3/lab-b-demo.sh
# Lab B's demo (Section 5.3.12): the compiled `serve-nest` on port 3716 (start rows,
# `curl -i` of /health and of a Nest 404, the probes, then SIGTERM and the rows of the
# stop) and a bad API_TOKEN on port 3717 (exit 2, nothing started). Port 3718 is only
# checked free. Each server is started with `&`, signalled by its pid and waited for by
# that pid; after 2 s a KILL ends it. The data folder (mktemp -d) is removed on every
# exit. It reads the LIVE tree: it runs `npm run build:nest` first. Run from the
# repository root, under `timeout`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
NODE=$(command -v node)
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3716 3717 3718; do
  [ "$(code http://127.0.0.1:$port/health)" = 000 ] || {
    echo "port $port is in use"; exit 1
  }
done
(cd acme-orders && npm run build:nest > /dev/null 2>&1) || { echo "build failed"; exit 1; }
tmp=$(mktemp -d)
pid=""
status=""
stop() { # TERM first, KILL after 2 s at most; sets $status (this pid only)
  [ -n "$pid" ] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.05; done
  kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  wait "$pid" 2>/dev/null
  status=$?
  pid=""
}
trap 'stop; rm -rf "$tmp"' EXIT
rows() { # the log rows as `message field=value ...`, without time, pid and the config
  "$NODE" --eval '
    const skip = new Set(["time", "level", "msg", "pid", "ms", "config"]);
    for (const line of require("node:fs").readFileSync(process.argv[1], "utf8")
      .split("\n").filter(Boolean)) {
      const row = JSON.parse(line);
      const rest = Object.entries(row).filter(([k]) => !skip.has(k))
        .map(([k, v]) => `${k}=${JSON.stringify(v)}`.replace(/^(\w+)="(.*)"$/, "$1=$2"));
      console.log(["", row.msg, ...rest].join(" ").trimEnd().replace(/^ /, "  "));
    }' "$1"
}
http() { # curl -i without the lines that vary
  curl -si -m 3 "$@" | tr -d '\r' | grep -vE '^(Date|Connection|Keep-Alive):'
}
echo '$ bash examples/5.3/lab-b-demo.sh'
echo "== serve-nest on port 3716"
echo '$ node api-nest/dist/api-nest/bin/serve-nest.mjs --dir DIR --port 3716'
env PATH="$PATH" API_TOKEN=a-demo-token-of-20-chars READINESS_GRACE_MS=100 \
  SHUTDOWN_TIMEOUT_MS=3000 \
  "$NODE" acme-orders/api-nest/dist/api-nest/bin/serve-nest.mjs --dir "$tmp/data" \
  --port 3716 > "$tmp/log" 2>&1 &
pid=$!
base=http://127.0.0.1:3716
for _ in $(seq 1 100); do [ "$(code $base/readyz)" = 200 ] && break; sleep 0.05; done
echo "rows at the start:"
rows "$tmp/log"
echo '$ curl -si http://127.0.0.1:3716/health   # Date, Connection, Keep-Alive left out'
http $base/health
echo
echo "probes: /livez $(code $base/livez), /readyz $(code $base/readyz)"
echo '$ curl -si http://127.0.0.1:3716/nope'
http $base/nope
echo
echo "== SIGTERM"
cp "$tmp/log" "$tmp/before"
echo '$ kill -TERM PID'
stop
echo "rows after the signal:"
tail -n +$(($(wc -l < "$tmp/before") + 1)) "$tmp/log" > "$tmp/after"
rows "$tmp/after"
echo "exit status seen by the shell: $status"
echo "data folder made by the store: $([ -d "$tmp/data" ] && echo yes || echo no)"
echo "== a token that is too short, port 3717"
echo '$ API_TOKEN=short node api-nest/dist/api-nest/bin/serve-nest.mjs --port 3717'
env PATH="$PATH" API_TOKEN=short "$NODE" \
  acme-orders/api-nest/dist/api-nest/bin/serve-nest.mjs --dir "$tmp/bad" --port 3717 \
  > "$tmp/bad.out" 2> "$tmp/bad.err" &
pid=$!
wait "$pid"
status=$?
pid=""
echo "exit status: $status; stderr: $(cat "$tmp/bad.err"); stdout bytes: $(wc -c < "$tmp/bad.out" | tr -d ' ')"
echo "data folder made: $([ -e "$tmp/bad" ] && echo yes || echo no)"
echo "ports after: $(code http://127.0.0.1:3716/health) $(code http://127.0.0.1:3717/health)" \
  "$(code http://127.0.0.1:3718/health) (000: nothing listens)"
