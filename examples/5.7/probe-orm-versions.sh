#!/usr/bin/env bash
# file: examples/5.7/probe-orm-versions.sh
# Section 5.7.10 names five ORM integrations and runs none. This script reads only the
# registry (`npm view`; nothing is installed, no package.json changes) and prints the
# versions and peer ranges the section's version box states. Run from the repository
# root:
#   timeout 120 bash examples/5.7/probe-orm-versions.sh > examples/5.7/probe-orm-versions-output.txt
#   (and again to probe-orm-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "\$ bash examples/5.7/probe-orm-versions.sh"
v() { echo "$1 $(npm view "$1" version 2>&1)"; }
p() { echo "$1 peers"; npm view "$1" peerDependencies --json 2>&1 | tr -d ' ' | tr -d '{}' | sed 's/^/  /' | grep -v '^ *$'; }
v @nestjs/typeorm; p @nestjs/typeorm
v typeorm
v @nestjs/mongoose; p @nestjs/mongoose
v mongoose
v prisma
v @prisma/client
echo "prisma dist-tags $(npm view prisma dist-tags --json | tr -d '\n ' | grep -oE '"(latest|prev)":"[^"]+"' | tr '\n' ' ')"
echo "@prisma/client@8.0.1 $(npm view @prisma/client@8.0.1 version 2>&1 | grep -oE 'E404' | head -1)"
v drizzle-orm
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd "$T" && npm pack drizzle-orm@0.45.4 --silent >/dev/null 2>&1 && tar xzf ./*.tgz)
echo "drizzle-orm node-sqlite export: $(node -e "console.log(Object.keys(require('$T/package/package.json').exports).some(k=>/node-sqlite/.test(k)))")"
