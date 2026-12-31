#!/usr/bin/env bash
# P8: which documentation pages could be fetched on the planning day (status only, plus
# a few quoted lines of the pages that answered 200). A page that answers 403/000 (the
# proxy refuses) is "recalled, verify" in the book; nothing from it is quoted.
set -u
status() { printf '%s %s\n' "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$1")" "$1"; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for u in \
  https://docs.nestjs.com/techniques/task-scheduling \
  https://docs.nestjs.com/techniques/events \
  https://docs.nestjs.com/techniques/queues \
  https://docs.nestjs.com/fundamentals/lifecycle-events \
  https://docs.bullmq.io \
  https://docs.bullmq.io/guide/retrying-failing-jobs \
  https://redis.io/docs \
  https://www.npmjs.com/package/bullmq \
  https://github.com/nestjs/schedule \
  https://raw.githubusercontent.com/nestjs/schedule/master/README.md \
  https://raw.githubusercontent.com/taskforcesh/bullmq/master/README.md \
  https://raw.githubusercontent.com/kelektiv/node-cron/main/README.md \
  https://nodejs.org/docs/v26.14.0/api/async_context.md \
  https://nodejs.org/docs/v26.14.0/api/sqlite.md \
  https://crontab.guru ; do status "$u"; done
echo "--- node-cron README, if it answered"
curl -s -m 30 -o "$T/cron.md" https://raw.githubusercontent.com/kelektiv/node-cron/main/README.md
grep -m3 -iE 'seconds|second' "$T/cron.md" | cut -c1-120
echo "--- Node async_context page, if it answered"
curl -s -m 30 -o "$T/als.md" https://nodejs.org/docs/v26.14.0/api/async_context.md
grep -m1 -E '^> Stability' "$T/als.md"
