#!/usr/bin/env bash
# file: examples/5.8/probe-reading.sh
# Prints the HTTP status of each page that Section 5.8.16 lists as tried (curl, body
# dropped, 15 s bound each). 000 means the proxy refused the connection.
# Usage (repository root): bash examples/5.8/probe-reading.sh
set -u
urls="
https://nodejs.org/api/async_context.html
https://raw.githubusercontent.com/nestjs/schedule/master/README.md
https://raw.githubusercontent.com/taskforcesh/bullmq/master/README.md
https://raw.githubusercontent.com/kelektiv/node-cron/main/README.md
https://docs.nestjs.com/techniques/task-scheduling
https://docs.nestjs.com/techniques/events
https://docs.bullmq.io/
"
for u in $urls; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$u")
  echo "$code $u"
done
