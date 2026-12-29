#!/usr/bin/env bash
# file: examples/5.2/probe-versions.sh
# Prints the versions named in the Chapter 5.2 version box, read from the repository's
# own node_modules (express, zod and the packages Express resolves were installed by
# Chapter 5.1 and Section 2.8.6), so nothing is installed and no network is used.
# Run from the repository root:
#   timeout 60 bash examples/5.2/probe-versions.sh > examples/5.2/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for name in typescript @types/node express @types/express zod router body-parser \
    finalhandler qs raw-body @types/express-serve-static-core; do
  echo "$name $(node -p "require('./node_modules/$name/package.json').version")"
done
