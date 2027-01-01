#!/usr/bin/env bash
# file: examples/5.10/lab-b-image.sh
# Lab B's image run (Section 5.10.12), adapted from the planning-day
# plan-probes/lab-prototype/docker-evidence.sh: builds acme-orders/api-nest/Dockerfile
# from a COPY of the files its COPY lines name, runs the image on the reserved port 3746
# (never printed), reads the three routes, the user, PID 1 and the installed packages, then
# stops it with `docker stop` and prints the coordinator's rows from the container's log.
# Inside this sandbox the build needs `--network host` and the proxy's CA in the context:
# the COPY and the variable are added to a probe-only copy of the file, so the Dockerfile in
# the repository is unchanged. If no daemon answers, the script starts a private dockerd
# with its own data root and stops it by the pid in its pidfile; with none it prints
# "docker: not run (no daemon)". Images and the container are removed at the end.
# Run from the repository root; it edits nothing in the repository.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
home=/tmp/dk512
started=no
work=$(mktemp -d)
IMG=acme-orders-nest-lab-b; NAME=nest-lab-b; PORT=3746
stop_daemon() {
  [ "$started" = yes ] || return 0
  local pid
  pid=$(cat "$home/d.pid" 2>/dev/null)
  [ -n "$pid" ] && kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 60); do
    [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null || break
    sleep 0.5
  done
  rm -f "$home/d.pid" "$home/d.sock"
  started=no
}
trap 'docker rm -f $NAME >/dev/null 2>&1; docker rmi -f $IMG >/dev/null 2>&1
  stop_daemon; rm -rf "$work"' EXIT
mkdir -p "$home"
if ! docker info >/dev/null 2>&1; then
  export DOCKER_HOST=unix://$home/d.sock
  if ! docker info >/dev/null 2>&1; then
    nohup dockerd --data-root "$home/data" --exec-root "$home/exec" \
      -H "unix://$home/d.sock" --pidfile "$home/d.pid" >"$work/dockerd.log" 2>&1 &
    started=yes
    for _ in $(seq 1 80); do docker info >/dev/null 2>&1 && break; sleep 0.5; done
  fi
fi
docker info >/dev/null 2>&1 || { echo "docker: not run (no daemon)"; exit 0; }
ctx=$work/acme-orders
mkdir "$ctx"
(cd acme-orders && cp -a package.json package-lock.json tsconfig.json src server \
  api-express api-contract "$ctx/" && mkdir "$ctx/api-nest" \
  && cp -a api-nest/src api-nest/bin api-nest/test api-nest/tsconfig.json \
    api-nest/tsconfig.build.json api-nest/Dockerfile api-nest/Dockerfile.dockerignore \
    "$ctx/api-nest/")
cp /root/.ccr/ca-bundle.crt "$ctx/ca.crt"
sed -E 's#^(FROM .* AS [a-z]+)$#\1\nCOPY ca.crt /ca.crt\nENV npm_config_cafile=/ca.crt#' \
  "$ctx/api-nest/Dockerfile" > "$ctx/api-nest/Dockerfile.probe"
cp "$ctx/api-nest/Dockerfile.dockerignore" "$ctx/api-nest/Dockerfile.probe.dockerignore"
echo '$ docker build -f api-nest/Dockerfile -t acme-orders-nest .   # from acme-orders/'
(cd "$ctx" && docker build -q --network host --build-arg HTTPS_PROXY="${HTTPS_PROXY:-}" \
  --build-arg HTTP_PROXY="${HTTP_PROXY:-}" --build-arg NO_PROXY="${NO_PROXY:-}" \
  -f api-nest/Dockerfile.probe -t $IMG . >"$work/build.txt" 2>&1) \
  && echo "build: ok" || { echo "build: failed"; tail -20 "$work/build.txt"; exit 1; }
echo '$ docker run -d -e API_TOKEN=... -p 127.0.0.1:PORT:3000 acme-orders-nest'
docker run -d --name $NAME -e API_TOKEN=a-demo-token-of-20-chars -p 127.0.0.1:$PORT:3000 \
  $IMG >/dev/null
for _ in $(seq 1 100); do
  curl -s -m 2 "127.0.0.1:$PORT/livez" >/dev/null 2>&1 && break
  sleep 0.2
done
echo "livez: $(curl -s -m 5 127.0.0.1:$PORT/livez)"
echo "readyz: $(curl -s -m 5 127.0.0.1:$PORT/readyz)"
echo "details: $(curl -s -m 5 -H 'authorization: Bearer tok-ana' \
  127.0.0.1:$PORT/health/details | node -e '
  const b = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  console.log(`${b.status}, readiness ${b.details.readiness.status}` +
    ` (${b.details.readiness.state})`)')"
echo "user in the container: $(docker exec $NAME id -un)"
echo "pid 1 is node: $(docker exec $NAME sh -c 'cat /proc/1/comm')"
echo "typescript absent: $(docker exec $NAME sh -c 'test -e node_modules/typescript && echo no || echo yes')"
echo "@nestjs/microservices present: $(docker exec $NAME sh -c 'test -e node_modules/@nestjs/microservices && echo yes || echo no')"
echo "@nestjs/platform-fastify absent: $(docker exec $NAME sh -c 'test -e node_modules/@nestjs/platform-fastify && echo no || echo yes')"
echo '$ docker stop NAME; docker inspect NAME --format {{.State.ExitCode}}'
docker stop -t 15 $NAME >/dev/null
echo "docker stop: exit code $(docker inspect $NAME --format '{{.State.ExitCode}}')"
docker logs $NAME 2>&1 | grep -oE '"msg":"[^"]+"(,"pid":1)?(,"step":"[a-z ]+")?' \
  | sed -E 's/,"pid":1//' | grep -E 'ready|shutdown|stopped|drained'
