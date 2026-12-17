#!/usr/bin/env bash
# file: examples/3.10/thresholds.sh
# Usage (repository root): bash examples/3.10/thresholds.sh
# Section 3.10.2: read the rating thresholds out of the web-vitals@6.2.3 source. The
# package is downloaded with `npm pack` into a temporary folder and is not a dependency.
set -u
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp" || exit 1
echo '$ npm pack web-vitals@6.2.3 --silent'
timeout 120 npm pack web-vitals@6.2.3 --silent || { echo "npm pack failed" >&2; exit 1; }
echo '$ tar xzf web-vitals-6.2.3.tgz'
tar xzf web-vitals-6.2.3.tgz
echo '$ grep -h "Thresholds: Metric" package/src/on*.ts'
grep -h "Thresholds: Metric" package/src/on*.ts
echo '$ sed -n "/const getRating/,/^};/p" package/src/lib/bindReporter.ts'
sed -n '/const getRating/,/^};/p' package/src/lib/bindReporter.ts
