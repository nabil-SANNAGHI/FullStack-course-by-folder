#!/usr/bin/env bash
# file: examples/3.11/exercises/ex-ignore/check-ignore.sh
# Usage (in a folder with a Dockerfile-less app and a .dockerignore):
#   BASE_IMAGE=<image> bash check-ignore.sh <app-dir>
# Sends <app-dir> as a build context (variants/context/Dockerfile copies it into the
# image), prints the size BuildKit reports, and checks that .env.local is not inside.
# Passes with a context under 10 kB and no .env.local. Needs a Docker daemon.
set -u
app=${1:?usage: check-ignore.sh <app-dir>}
base=${BASE_IMAGE:-node:26.14.0-bookworm-slim}
cd "$app" || exit 2
echo "KEY=s3cret" >.env.local
trap 'rm -f .env.local; docker rmi -f acme-ex-ctx >/dev/null 2>&1' EXIT
size=$(timeout 600 docker build --network host --progress=plain \
  --build-arg BASE_IMAGE="$base" -t acme-ex-ctx -f variants/context/Dockerfile . 2>&1 |
  grep -E 'transferring context: [0-9.]+ ?[kMG]?B' | tail -n 1 |
  sed -E 's/^#[0-9]+ //; s/ [0-9.]+s done//')
echo "$size"
# Convert the reported size to bytes: B, kB, MB, GB (decimal, as BuildKit prints).
bytes=$(echo "$size" | sed -E 's/.*context: //' | awk '{
  n = $1; u = $1; gsub(/[0-9.]/, "", u); gsub(/[^0-9.]/, "", n)
  if ($2 != "") u = $2
  m = (u == "kB") ? 1e3 : (u == "MB") ? 1e6 : (u == "GB") ? 1e9 : 1
  printf "%d", n * m }')
secret=present
docker run --rm acme-ex-ctx cat /ctx/.env.local >/dev/null 2>&1 || secret=absent
echo ".env.local in the context: $secret"
if [ "${bytes:-0}" -lt 10000 ] && [ "$secret" = absent ]; then
  echo "PASS: context under 10 kB, no .env.local"
else
  echo "FAIL: context ${bytes:-?} bytes (wanted under 10000), .env.local $secret"
  exit 1
fi
