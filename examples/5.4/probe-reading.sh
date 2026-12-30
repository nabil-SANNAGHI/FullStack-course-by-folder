#!/usr/bin/env bash
# file: examples/5.4/probe-reading.sh
# Prints the HTTP status of each page that Section 5.4.16 lists as fetched (curl, body
# dropped, 15 s bound each). One docs.nestjs.com page is tried as evidence that the
# site is blocked here; the other docs pages are listed as recalled, not probed.
# Output: one 'status url' line each.
# Usage (repository root): bash examples/5.4/probe-reading.sh
set -u
urls="
https://standardschema.dev/
https://docs.nestjs.com/controllers
https://zod.dev/
https://raw.githubusercontent.com/typestack/class-validator/develop/README.md
https://raw.githubusercontent.com/typestack/class-transformer/develop/README.md
https://raw.githubusercontent.com/nestjs/nest/master/Readme.md
"
for u in $urls; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$u")
  echo "$code $u"
done
