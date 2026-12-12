#!/usr/bin/env bash
# file: examples/3.8/lab/probe-extension.sh
# Usage (repository root): bash examples/3.8/lab/probe-extension.sh
# Section 3.8.11 pitfall: a .ts extension in an import path fails in web-next.
# The broken file is copied in for the check and removed again. Nothing varies.
set -u
cd "$(dirname "$0")/../../../acme-orders"
target=web-next/test/lab-extension.mts
trap 'rm -f "$target"' EXIT
cp ../examples/3.8/broken/lab-extension.mts "$target"
echo '$ cp ../examples/3.8/broken/lab-extension.mts web-next/test/'
echo '$ npx tsc -p web-next | grep TS5097 | fold -s -w 88'
npx tsc -p web-next | grep TS5097 | fold -s -w 88 | sed 's/ *$//'
