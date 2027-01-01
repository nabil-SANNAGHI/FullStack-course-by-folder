#!/usr/bin/env bash
# P10: what an upgrade reads and what a deprecation looks like. Registry metadata (npm
# view), the installed 12.8.0 typings (every @deprecated tag), the official migration
# guide (raw.githubusercontent.com, saved headings only), and the Node flags a team can
# use to make its own deprecations loud. $1 is the scratch folder with node_modules.
set -u
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
N=${1:?scratch folder with node_modules}
j() { node -e "console.log(JSON.stringify(JSON.parse(process.argv[1]) ?? null))" "$1"; }
echo "== dist-tags of @nestjs/core"
npm view @nestjs/core dist-tags --json | tr -d '\n '; echo
for v in 11.2.16 12.8.0; do
  echo "== @nestjs/core@$v: type, engines, peers"
  echo "type=$(npm view @nestjs/core@$v type) engines=$(npm view @nestjs/core@$v engines --json | tr -d '\n ')"
  npm view @nestjs/core@$v peerDependencies --json | tr -d '\n '; echo
  echo "-- @nestjs/platform-express@$v dependencies"
  npm view @nestjs/platform-express@$v dependencies --json | tr -d '\n '; echo
done
echo "== the TypeScript constraint"
echo "@nestjs/cli@12.1.0 typescript: $(npm view @nestjs/cli@12.1.0 dependencies.typescript)"
echo "@nestjs/schematics $(npm view @nestjs/schematics version): peers $(npm view @nestjs/schematics peerDependencies --json | tr -d '\n ') engines $(npm view @nestjs/schematics engines --json | tr -d '\n ')"
echo "typescript-eslint@8.79.0 peer typescript: $(npm view typescript-eslint@8.79.0 peerDependencies.typescript)"
echo "typescript dist-tags: $(npm view typescript dist-tags --json | tr -d '\n ')"
echo "== every @deprecated declaration in the installed 12.8.0 typings of @nestjs/common and core"
node --input-type=module -e '
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const root = process.argv[1];
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".d.ts") ? [join(d, e.name)] : []);
const found = new Map();
for (const pkg of ["common", "core"]) {
  for (const file of walk(join(root, "node_modules/@nestjs", pkg))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/\/\*\*(?:(?!\*\/)[\s\S])*?@deprecated(?:(?!\*\/)[\s\S])*?\*\/\s*([^\n]*)/g)) {
      const decl = (m[1] ?? "").trim().replace(/[({<:;=].*$/, "").replace(/^(export |declare |static |abstract |readonly |protected |private |get |set |const |class |function |interface |type )+/, "").trim();
      found.set(`${pkg}: ${decl}`, true);
    }
  }
}
const names = [...found.keys()].sort();
console.log(`${names.length} deprecated declarations`);
for (const n of names) console.log("  " + n);
' "$N"
echo "== headings of the official migration guide, 11 to 12 (raw.githubusercontent.com, read today)"
curl -s --max-time 30 https://raw.githubusercontent.com/nestjs/docs.nestjs.com/master/content/migration.md \
  | grep -E '^#### ' | sed 's/^#### //' | sed -n 1,60p
echo "== packages named (never installed in the repository): latest versions, read today"
for p in @nestjs/observe @opentelemetry/sdk-node @opentelemetry/instrumentation-nestjs-core nestjs-pino pino hono fastify express; do echo "$p $(npm view $p version)"; done
echo "@nestjs/observe: $(npm view @nestjs/observe description)"
echo "@nestjs/observe peers @nestjs/core: $(npm view @nestjs/observe peerDependencies --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)["@nestjs/core"]))')"
echo "== Node's own switches for a team's deprecations (a child process each)"
S='process.on("warning", (w) => console.log("warning event:", w.name, w.code)); process.emitWarning("old api", { type: "DeprecationWarning", code: "DEP_ACME" }); setImmediate(() => console.log("after"));'
for flag in "" --no-deprecation --throw-deprecation; do
  out=$(node $flag -e "$S" 2>/dev/null); code=$?
  echo "flag [${flag:-none}]: exit $code; stdout: $(echo "$out" | tr '\n' '|')"
done
