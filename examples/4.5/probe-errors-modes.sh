#!/usr/bin/env bash
# file: examples/4.5/probe-errors-modes.sh
# Runs the 4.5.6 examples twice. The sandbox runs as root, which ignores mode bits, so
# permissions.mts also runs as uid 65534 through setpriv, from a copy in a folder that
# user can read (/tmp/claude-0/... is not readable by it). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.5
copy=$(mktemp -d /tmp/perm-copy-XXXXXX)
cp $out/permissions.mts "$copy/" && chmod -R a+rX "$copy"
for r in "" "-run1"; do
  timeout 60 node $out/errors.mts > $out/errors-output$r.txt 2>&1
  timeout 60 node $out/permissions.mts > $out/permissions-root-output$r.txt 2>&1
  timeout 60 setpriv --reuid=65534 --regid=65534 --clear-groups env HOME=/tmp \
    "$(which node)" "$copy/permissions.mts" > $out/permissions-nobody-output$r.txt 2>&1
done
rm -rf "$copy"
for f in errors permissions-root permissions-nobody; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
