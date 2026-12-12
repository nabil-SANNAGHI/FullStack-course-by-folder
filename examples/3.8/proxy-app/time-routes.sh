#!/usr/bin/env bash
# file: examples/3.8/proxy-app/time-routes.sh
# Usage: bash time-routes.sh <host:port/path> [runs]: total seconds of each request.
url=$1
for _ in $(seq "${2:-5}"); do
  curl -s -o /dev/null -w "%{time_total}\n" "$url"
done
