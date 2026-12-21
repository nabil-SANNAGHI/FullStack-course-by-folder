#!/usr/bin/env bash
# file: examples/4.4/probe-pipeline-typing.sh
# Type-checks the array form of pipeline with options (expected to fail). Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
cat > examples/4.4/broken/tsconfig.probe.json <<'JSON'
{
  "extends": "../../../acme-orders/tsconfig.json",
  "include": ["pipeline-array.mts"]
}
JSON
timeout 120 npx tsc --noEmit -p examples/4.4/broken/tsconfig.probe.json 2>&1 \
  | cut -c1-150 | head -6
rm examples/4.4/broken/tsconfig.probe.json
