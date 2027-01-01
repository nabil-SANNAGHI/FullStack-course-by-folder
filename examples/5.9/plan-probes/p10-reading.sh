#!/usr/bin/env bash
# P10: which documentation pages could be fetched on the planning day (status only). A
# page that answers 403/000 (the proxy refuses) is "recalled, verify" in the book; nothing
# from it is quoted. Pages that answered 200 are read for the few facts named in the plan.
set -u
status() { printf '%s %s\n' "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$1")" "$1"; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for u in \
  https://docs.nestjs.com/microservices/basics \
  https://docs.nestjs.com/microservices/redis \
  https://docs.nestjs.com/microservices/custom-transport \
  https://docs.nestjs.com/microservices/exception-filters \
  https://docs.nestjs.com/faq/hybrid-application \
  https://redis.io/docs/latest/develop/interact/pubsub/ \
  https://www.npmjs.com/package/@nestjs/microservices \
  https://raw.githubusercontent.com/nestjs/nest/master/packages/microservices/README.md \
  https://raw.githubusercontent.com/nestjs/nest/master/packages/microservices/server/server-tcp.ts \
  https://nodejs.org/docs/v26.14.0/api/async_context.md \
  https://nodejs.org/docs/v26.14.0/api/net.md ; do status "$u"; done
echo "--- Node async_context page, if it answered"
curl -s -m 30 -o "$T/als.md" https://nodejs.org/docs/v26.14.0/api/async_context.md
grep -m1 -E '^> Stability' "$T/als.md"
echo "--- Node net page: Server.address() mention, if it answered"
curl -s -m 30 -o "$T/net.md" https://nodejs.org/docs/v26.14.0/api/net.md
grep -m1 -E '^### `server.address\(\)`' "$T/net.md"
