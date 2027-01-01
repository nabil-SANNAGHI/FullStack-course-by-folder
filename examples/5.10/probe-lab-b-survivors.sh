#!/usr/bin/env bash
# file: examples/5.10/probe-lab-b-survivors.sh
# The survivors of probe-lab-b-mutants.sh that change the Dockerfile (Section 5.10.12),
# each one built and run as an image, because the static tests cannot see what a build
# does. For every survivor in the detail file's .tsv (default
# examples/5.10/lab-b-mutants-detail.txt.tsv) whose file is the Dockerfile, the mutant is
# applied to a COPY of the files the COPY lines name (as lab-b-image.sh does, with the
# proxy's CA added to a probe-only copy of the file), `docker build` runs with
# --progress=plain, and, if the build succeeds, the image runs on the reserved port 3747
# (never printed) and /livez is asked. It prints the unmutated image first, then one line
# per survivor: the failing step and its exit code, the first TypeScript error, or "the
# image builds and answers /livez". If no daemon answers, a private dockerd is started and
# stopped by the pid in its pidfile; with none it prints "docker: not run (no daemon)".
# It reads the LIVE tree and edits nothing in it. Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.10/lab-b-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
home=/tmp/dk512
started=no
work=$(mktemp -d)
IMG=acme-orders-nest-lab-b-survivor; NAME=nest-lab-b-survivor; PORT=3747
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
LIVE0=$(sha256sum "$real/api-nest/Dockerfile")
fresh() { # the files the COPY lines name, and the probe-only CA
  rm -rf "$ctx"; mkdir "$ctx"
  (cd "$real" && cp -a package.json package-lock.json tsconfig.json src server \
    api-express api-contract "$ctx/" && mkdir "$ctx/api-nest" \
    && cp -a api-nest/src api-nest/bin api-nest/test api-nest/tsconfig.json \
      api-nest/tsconfig.build.json api-nest/Dockerfile api-nest/Dockerfile.dockerignore \
      "$ctx/api-nest/")
  cp /root/.ccr/ca-bundle.crt "$ctx/ca.crt"
}
probe() { # builds and runs the Dockerfile in $ctx; prints one line
  sed -E 's#^(FROM .* AS [a-z]+)$#\1\nCOPY ca.crt /ca.crt\nENV npm_config_cafile=/ca.crt#' \
    "$ctx/api-nest/Dockerfile" > "$ctx/api-nest/Dockerfile.probe"
  cp "$ctx/api-nest/Dockerfile.dockerignore" "$ctx/api-nest/Dockerfile.probe.dockerignore"
  if (cd "$ctx" && docker build --progress=plain --network host \
      --build-arg HTTPS_PROXY="${HTTPS_PROXY:-}" --build-arg HTTP_PROXY="${HTTP_PROXY:-}" \
      --build-arg NO_PROXY="${NO_PROXY:-}" -f api-nest/Dockerfile.probe -t $IMG . \
      > "$work/build.txt" 2>&1); then
    docker run -d --name $NAME -e API_TOKEN=a-demo-token-of-20-chars \
      -p 127.0.0.1:$PORT:3000 $IMG >/dev/null
    for _ in $(seq 1 100); do
      curl -s -m 2 "127.0.0.1:$PORT/livez" >/dev/null 2>&1 && break
      sleep 0.2
    done
    code=$(curl -s -o /dev/null -m 5 -w '%{http_code}' 127.0.0.1:$PORT/livez)
    if [ "$code" = 200 ]; then echo "the image builds and /livez answers 200"
    else
      echo "the image builds, but /livez does not answer"
      echo "    the container is $(docker inspect -f \
        '{{.State.Status}}, exit code {{.State.ExitCode}}' $NAME); first error:" \
        "$(docker logs $NAME 2>&1 | grep -m1 -oE 'ERR_[A-Z_]+')"
    fi
    docker rm -f $NAME >/dev/null 2>&1
  else
    local err step
    err=$(grep -m1 -oE "error TS[0-9]+: .*'[^']+'" "$work/build.txt" \
      | sed -E "s/error (TS[0-9]+): .*'([^']+)'.*/\1 about '\2'/")
    step=$(grep -m1 -oE 'process "[^"]+" did not complete successfully: exit code: [0-9]+' \
      "$work/build.txt" | sed -E 's/ did not complete successfully: exit code:/ exit/')
    echo "the build FAILS at ${step:-a step that is not a process}"
    [ -n "$err" ] && echo "    first error: $err"
  fi
  docker rmi -f $IMG >/dev/null 2>&1
}
echo '$ bash examples/5.10/probe-lab-b-survivors.sh'
fresh; printf 'unmutated: '; probe
while IFS=$'\t' read -r id verdict how file line cls from to; do
  [ "$verdict" = survived ] || continue
  [ "${file##*/}" = Dockerfile ] || continue
  fresh
  tool=lab-b-config-mutants; [ "${id:0:1}" = m ] && tool=lab-b-manual-mutants
  applied=$(node --disable-warning=ExperimentalWarning \
    "$root/examples/5.10/$tool.mjs" apply "$real" "$ctx" "${id:1}")
  [ "$applied" = ok ] || { echo "$id: not applied"; continue; }
  printf '%s Dockerfile:%s %s: %s => %s\n    ' "$id" "$line" "$cls" "$from" "${to:-(deleted)}"
  probe
done < "$tsv"
echo "live Dockerfile unchanged: \
$([ "$LIVE0" = "$(sha256sum "$real/api-nest/Dockerfile")" ] && echo yes || echo NO)"
