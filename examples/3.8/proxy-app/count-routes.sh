#!/usr/bin/env bash
# file: examples/3.8/proxy-app/count-routes.sh
# Usage: bash count-routes.sh <url> [times]: print the x-* counters of each request.
url=$1
for _ in $(seq "${2:-4}"); do
  curl -si "$url" | grep -iE '^x-(use|force|revalidate)' \
    | sort | tr -d '\r' | paste -sd' '
done
