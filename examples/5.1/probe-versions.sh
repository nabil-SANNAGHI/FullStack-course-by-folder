#!/usr/bin/env bash
# file: examples/5.1/probe-versions.sh
# Prints the versions and machine facts named in the Chapter 5.1 version box: it
# installs express 5.3.0 and @types/express 5.0.6 in a temporary folder (the repository
# gets them at Section 5.1.2, Lab A), prints what npm resolved for their dependencies,
# whether the installed router has `listRoutes` (Section 5.1.10), and the npm dist-tags
# of express. Prints "not run" for the registry facts when npm cannot reach it.
# Run from the repository root:
#   timeout 300 bash examples/5.1/probe-versions.sh > examples/5.1/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "platform $(uname -sm)"

cd "$work" || exit 1
echo '{"name":"probe","private":true,"type":"module"}' > package.json
if ! timeout 120 npm install --no-audit --no-fund --ignore-scripts --save-exact \
    express@5.3.0 @types/express@5.0.6 >npm.log 2>&1; then
  echo "express: not run (npm install failed)"
  exit 0
fi
for name in express @types/express router path-to-regexp body-parser finalhandler qs \
    send serve-static @types/express-serve-static-core; do
  echo "$name $(node -p "require('./node_modules/$name/package.json').version")"
done
echo "express engines.node $(node -p \
  "require('./node_modules/express/package.json').engines.node")"
echo "express requires router $(node -p \
  "require('./node_modules/express/package.json').dependencies.router")"
cat > check.mjs <<'JS'
import express from "express";
const app = express();
console.log("typeof app.router.listRoutes", typeof app.router.listRoutes);
JS
node check.mjs
echo "npm dist-tags:"
timeout 60 npm view express dist-tags --json 2>/dev/null | node -e '
  const t = JSON.parse(require("fs").readFileSync(0, "utf8"));
  console.log("  latest " + t.latest);
  console.log("  latest-4 " + t["latest-4"]);' || echo "  not run (registry unreachable)"
echo "express 4.22.3 on the registry: $(timeout 60 npm view express@4.22.3 version \
  2>/dev/null || echo not run)"
