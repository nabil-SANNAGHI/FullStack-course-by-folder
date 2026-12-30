#!/usr/bin/env bash
# file: examples/5.2/probe-reading.sh
# Prints the HTTP status of each page that Section 5.2.16 lists as fetched (curl, body
# dropped, 15 s bound each). The expressjs.com and docs.nestjs.com pages are blocked
# here and are listed as recalled, not probed. Output: one 'status url' line each.
# Usage (repository root): bash examples/5.2/probe-reading.sh
set -u
urls="
https://nodejs.org/api/http.html
https://nodejs.org/api/test.html
https://raw.githubusercontent.com/expressjs/express/master/History.md
https://raw.githubusercontent.com/pillarjs/router/master/README.md
https://raw.githubusercontent.com/pillarjs/finalhandler/master/README.md
https://raw.githubusercontent.com/expressjs/body-parser/master/README.md
https://raw.githubusercontent.com/ljharb/qs/main/README.md
https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
https://zod.dev/
"
for u in $urls; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$u")
  echo "$code $u"
done
