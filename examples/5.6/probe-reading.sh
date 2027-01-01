#!/usr/bin/env bash
# file: examples/5.6/probe-reading.sh
# Prints the HTTP status of each page that Section 5.6.16 lists as fetched or tried (curl,
# body dropped, 15 s bound each). Three docs.nestjs.com pages and the nestjs-cls site are
# tried as evidence that they are blocked here; the others are public pages and READMEs.
# Output: one 'status url' line each (000 means the proxy refused the connection).
# Usage (repository root): bash examples/5.6/probe-reading.sh
set -u
urls="
https://docs.nestjs.com/techniques/configuration
https://docs.nestjs.com/fundamentals/injection-scopes
https://docs.nestjs.com/recipes/async-local-storage
https://papooch.github.io/nestjs-cls/
https://nodejs.org/api/async_context.html
https://raw.githubusercontent.com/nestjs/config/master/README.md
https://raw.githubusercontent.com/Papooch/nestjs-cls/main/README.md
"
for u in $urls; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$u")
  echo "$code $u"
done
