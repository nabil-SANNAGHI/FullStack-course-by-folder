#!/usr/bin/env bash
# file: examples/3.10/exercises/ex-lcp/measure.sh
# Starter for the exercise "Challenge: which part moved" (Section 3.10.13).
# Usage: ATTR_JS=<web-vitals attribution build> bash measure.sh <url> <runs>
# Print the four LCP parts of <runs> fresh loads of <url> with perf-app/lcp-parts.mjs
# (Section 3.10.6) under the throttle: one line per load, value and four parts.
set -u
url=$1
runs=$2
echo "TODO: measure $url ($runs runs)"
