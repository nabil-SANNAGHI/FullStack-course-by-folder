#!/usr/bin/env bash
# P13c: the prototype's api-nest/Dockerfile built and run for real (Section 5.10.7).
# Needs a Docker daemon: DOCKER_HOST must point at one (the planner used a throwaway
# dockerd with its own data root, as Section 4.11.12 did). Inside this agent sandbox the
# container build needs --network host and the proxy's CA bundle copied into the build
# context (the Dockerfile is NOT changed: a probe-only copy of it installs the CA).
# Prints only what does not vary: no port, id, size, time. Images, container and the
# copy are removed at the end. Usage, from the repository root:
#   DOCKER_HOST=unix:///path NM=<scratch folder> bash .../docker-evidence.sh
set -u
source "$(dirname "$0")/copy-lib.sh"
make_copy
: "${DOCKER_HOST:?point DOCKER_HOST at a daemon}"
cd "$T"
npm install --package-lock-only --ignore-scripts --no-audit --no-fund >/dev/null 2>&1
cp /root/.ccr/ca-bundle.crt ca.crt
sed -E 's#^(FROM .* AS [a-z]+)$#\1\nCOPY ca.crt /ca.crt\nENV npm_config_cafile=/ca.crt#' api-nest/Dockerfile > api-nest/Dockerfile.probe
cp api-nest/Dockerfile.dockerignore api-nest/Dockerfile.probe.dockerignore
IMG=acme-orders-nest-plan-probe; NAME=nest-plan-probe
cleanup() { docker rm -f $NAME >/dev/null 2>&1; docker rmi -f $IMG >/dev/null 2>&1; }
trap 'cleanup; rm -rf "$W"; [ -z "$OWN" ] || rm -rf "$OWN"' EXIT
docker build -q --network host --build-arg HTTPS_PROXY="${HTTPS_PROXY:-}" --build-arg HTTP_PROXY="${HTTP_PROXY:-}" \
  --build-arg NO_PROXY="${NO_PROXY:-}" -f api-nest/Dockerfile.probe -t $IMG . >/dev/null && echo "build: ok"
docker run -d --name $NAME -e API_TOKEN=a-test-token-of-20-chars-or-more -p 127.0.0.1:0:3000 $IMG >/dev/null
P=""; for _ in $(seq 1 50); do
  P=$(docker port $NAME 3000/tcp | head -1 | sed 's/.*://')
  curl -s -m 2 "127.0.0.1:$P/livez" >/dev/null 2>&1 && break; sleep 0.2
done
echo "livez: $(curl -s -m 5 127.0.0.1:$P/livez)"
echo "readyz: $(curl -s -m 5 127.0.0.1:$P/readyz)"
echo "details: $(curl -s -m 5 -H 'authorization: Bearer tok-ana' 127.0.0.1:$P/health/details)"
echo "user in the container: $(docker exec $NAME id -un)"
echo "pid 1 is node: $(docker exec $NAME sh -c 'cat /proc/1/comm')"
echo "dev packages absent: $(docker exec $NAME sh -c 'test -e node_modules/typescript && echo no || echo yes')"
echo "@nestjs/microservices present: $(docker exec $NAME sh -c 'test -e node_modules/@nestjs/microservices && echo yes || echo no')"
docker stop -t 15 $NAME >/dev/null
echo "docker stop: exit code $(docker inspect $NAME --format '{{.State.ExitCode}}')"
docker logs $NAME 2>&1 | grep -oE '"msg":"[^"]+"(,"pid":1)?(,"step":"[a-z ]+")?' | sed -E 's/,"pid":1//' | grep -E 'shutdown|stopped|drained|ready'
