#!/usr/bin/env bash
# file: examples/3.10/solutions/ex-lcp/measure.sh
# Usage: ATTR_JS=<web-vitals attribution build> bash measure.sh <url> <runs>
set -u
url=$1
runs=$2
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../perf-app" || exit 1
node lcp-parts.mjs "$url" "$runs" --slow
