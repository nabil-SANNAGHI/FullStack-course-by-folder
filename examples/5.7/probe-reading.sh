#!/usr/bin/env bash
# file: examples/5.7/probe-reading.sh
# Prints the HTTP status of each page that Section 5.7.16 lists as tried (curl, body
# dropped, 15 s bound each). 000 means the proxy refused the connection.
# Usage (repository root): bash examples/5.7/probe-reading.sh
set -u
urls="
https://nodejs.org/api/sqlite.html
https://raw.githubusercontent.com/nodejs/node/main/doc/api/sqlite.md
https://sqlite.org/rescode.html
https://docs.nestjs.com/techniques/database
https://docs.nestjs.com/fundamentals/custom-providers
https://martinfowler.com/eaaCatalog/repository.html
https://martinfowler.com/eaaCatalog/unitOfWork.html
"
for u in $urls; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$u")
  echo "$code $u"
done
