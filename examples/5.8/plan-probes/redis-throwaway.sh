# Sourced by the probe scripts: start_redis picks a free port, starts a redis-server on
# 127.0.0.1 with no persistence in a mktemp folder, waits for PING and sets REDIS_PORT,
# REDIS_PID and REDIS_DIR; stop_redis stops ONLY that pid (the one this script started)
# and removes the folder. No redis-server that was running before is touched.
start_redis() {
  REDIS_PORT=$(node -e 'const s=require("node:net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
  REDIS_DIR=$(mktemp -d)
  redis-server --port "$REDIS_PORT" --bind 127.0.0.1 --save "" --appendonly no \
    --dir "$REDIS_DIR" > "$REDIS_DIR/redis.log" 2>&1 &
  REDIS_PID=$!
  for _ in $(seq 1 50); do
    [ "$(redis-cli -p "$REDIS_PORT" ping 2>/dev/null)" = "PONG" ] && break
    sleep 0.1
  done
  export REDIS_PORT REDIS_PID REDIS_DIR
}
stop_redis() {
  [ -n "${REDIS_PID:-}" ] && kill "$REDIS_PID" 2>/dev/null && wait "$REDIS_PID" 2>/dev/null
  [ -n "${REDIS_DIR:-}" ] && rm -rf "$REDIS_DIR"
  REDIS_PID=""
}
