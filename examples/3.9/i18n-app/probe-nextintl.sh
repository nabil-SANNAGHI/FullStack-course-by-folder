#!/usr/bin/env bash
# file: examples/3.9/i18n-app/probe-nextintl.sh
# Section 3.9.9: what npm says about next-intl. Nothing is installed: the dry run works
# in a scratch copy of the manifest plus the fixture's installed tree (hard links) and
# changes nothing in the fixture.
set -u
cd "$(dirname "$0")"
scratch=$(mktemp -d)
cp package.json "$scratch/"
cp -al node_modules "$scratch/node_modules"
echo '$ npm view next-intl version'
timeout 60 npm view next-intl version
echo '$ npm view next-intl peerDependencies --json'
timeout 60 npm view next-intl peerDependencies --json
echo "\$ npm install next-intl --dry-run 2>&1 | grep -v '^add ' | fold -s -w 88 | sed 's/ *\$//'"
(cd "$scratch" && timeout 120 npm install next-intl --dry-run 2>&1 | grep -v '^add ' | fold -s -w 88 | sed 's/ *$//')
rm -rf "$scratch"
