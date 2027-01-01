#!/usr/bin/env bash
# P16: which documentation hosts answered, and what was looked up on them. The three that
# answered are nodejs.org (the CLI and http pages), raw.githubusercontent.com (the Nest
# documentation repository's migration guide, the Terminus README). docs.nestjs.com,
# fastify.dev, hono.dev, swc.rs and opentelemetry.io did not answer (the proxy refuses);
# they are named "verify at" in the book and are not fetched again here.
set -u
get() { curl -s -o "$2" -w '%{http_code}' --max-time 30 "$1"; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
V=v26.15.1
for page in cli http; do
  code=$(get "https://nodejs.org/docs/$V/api/$page.md" "$T/$page.md")
  echo "nodejs.org/docs/$V/api/$page.md -> $code"
done
for flag in '--cpu-prof' '--cpu-prof-dir' '--throw-deprecation' '--no-deprecation' '--trace-deprecation' '--max-old-space-size-percentage' '--watch'; do
  n=$(grep -c -- "^### \`$flag" "$T/cli.md")
  echo "  cli.md documents $flag: $([ "$n" -gt 0 ] && echo yes || echo no)"
done
for m in 'server.close(' 'server.closeIdleConnections()' 'server.closeAllConnections()'; do
  n=$(grep -c -F -- "### \`$m" "$T/http.md")
  echo "  http.md documents $m: $([ "$n" -gt 0 ] && echo yes || echo no)"
done
code=$(get https://raw.githubusercontent.com/nestjs/docs.nestjs.com/master/content/migration.md "$T/mig.md")
echo "raw.githubusercontent.com nestjs/docs.nestjs.com content/migration.md -> $code"
echo "  headings: $(grep -c '^#### ' "$T/mig.md")"
echo "  says 'Express graceful shutdown': $(grep -c 'Express graceful shutdown' "$T/mig.md")"
echo "  says 'HealthIndicatorService': $(grep -c 'HealthIndicatorService' "$T/mig.md") lines"
code=$(get https://raw.githubusercontent.com/nestjs/terminus/master/README.md "$T/terminus.md")
echo "raw.githubusercontent.com nestjs/terminus README.md -> $code"
