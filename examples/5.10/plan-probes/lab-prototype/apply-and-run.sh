#!/usr/bin/env bash
# Throwaway lab prototype behind the numbers of course/plans/chapter-5.10.md "Lab". Usage,
# from the repository root:  NM=<scratch folder> bash examples/5.10/plan-probes/lab-prototype/apply-and-run.sh
# (NM is a folder with node_modules from install-scratch.sh; without it one is installed
# and removed on exit). Copies the parts of acme-orders/ that api-nest needs into a mktemp
# folder (removed on exit; the live tree is NOT touched), links node_modules to the
# scratch install, overlays every *.mts.txt (and *.json.txt, Dockerfile.txt) of this
# folder (path kept, ".txt" dropped), type-checks and builds api-nest, and prints test
# summaries. These files are NOT lab code: the section writers write the lab afresh.
# KEEP=1 keeps the copy and prints its path.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../../.." && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
OWN=""
if [ -z "${NM:-}" ]; then NM=$(bash "$ROOT/examples/5.10/plan-probes/install-scratch.sh"); OWN=$NM; fi
W=$(mktemp -d)
T=$W/acme-orders   # the course/ folder is its sibling, as in the repository
mkdir -p "$T" "$W/course"
trap '[ -n "${KEEP:-}" ] || rm -rf "$W"; [ -z "$OWN" ] || rm -rf "$OWN"' EXIT
for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
rm -rf "$T/api-nest/dist"
cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/package-lock.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
cp "$ROOT/course/versions.md" "$W/course/versions.md"
ln -s "$NM/node_modules" "$T/node_modules"
# what the lab changes in package.json (exact pins; the lock file is the writer's job)
(cd "$T" && node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
delete p.devDependencies["@nestjs/microservices"];
p.dependencies["@nestjs/microservices"] = "12.8.0";
p.dependencies["@nestjs/terminus"] = "12.2.1";
p.devDependencies["@nestjs/platform-fastify"] = "12.8.0";
p.devDependencies["fastify"] = "5.12.10";
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");
')
(cd "$HERE" && find . -name '*.txt' -not -name 'README*') | while read -r f; do
  mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
done
cd "$T"
summary() { grep -E '^ℹ (tests|pass|fail|skipped)' | tr '\n' ' '; echo; }
echo "typecheck api-nest: $(node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | wc -l) lines of errors"
node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | head -${HEAD:-40}
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
echo "all Nest tests:"
timeout -k 5 900 node --test --test-timeout=60000 "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | tee "$T/nest.log" | summary
grep -E "^ *✖" "$T/nest.log" | sort | uniq | head -60
echo "tests per new or changed file:"
for f in $(cd "$HERE" && find . -name '*.test.mts.txt' | sed 's#^\./##; s#\.mts\.txt$##'); do
  b=api-nest/dist/${f%.test}.test.mjs
  [ -f "$b" ] || continue
  n=$(timeout -k 5 120 node --test --test-timeout=60000 "$b" 2>&1 | grep -E '^ℹ tests' | grep -oE '[0-9]+')
  echo "  $(basename "$f") $n"
done
echo "shared suite against the Part 04 server and the Express app (unchanged counts):"
node --test server/test/contract.test.mts 2>&1 | summary
node --test api-express/test/contract.test.mts 2>&1 | summary
echo "leftover processes (must print nothing):"; pgrep -f "node .*$W" || true
[ -z "${KEEP:-}" ] || echo "KEPT $T"
