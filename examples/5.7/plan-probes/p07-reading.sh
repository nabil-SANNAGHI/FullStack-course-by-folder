#!/usr/bin/env bash
# P7: which documentation pages could be fetched on the planning day (status only, plus
# three lines of the Node pages). A page that answers 403/000 (the proxy refuses) is
# "recalled, verify" in the book; nothing from it is quoted.
set -u
status() { printf '%s %s\n' "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$1")" "$1"; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for u in \
  https://nodejs.org/docs/v26.14.0/api/sqlite.md \
  https://nodejs.org/docs/v26.14.0/api/deprecations.md \
  https://docs.nestjs.com/techniques/database \
  https://docs.nestjs.com/recipes/prisma \
  https://docs.nestjs.com/techniques/mongodb \
  https://docs.nestjs.com/fundamentals/custom-providers \
  https://typeorm.io \
  https://mongoosejs.com \
  https://www.prisma.io/docs \
  https://orm.drizzle.team \
  https://sqlite.org/lang_upsert.html ; do status "$u"; done
curl -s -m 30 -o "$T/sqlite.md" https://nodejs.org/docs/v26.14.0/api/sqlite.md
grep -m1 '^> Stability' "$T/sqlite.md"
grep -m1 'is a deprecated alias for `Database`' "$T/sqlite.md"
curl -s -m 30 -o "$T/dep.md" https://nodejs.org/docs/v26.14.0/api/deprecations.md
grep -A9 '^### DEP0210' "$T/dep.md" | grep -E '^(### DEP0210|Type:)'
