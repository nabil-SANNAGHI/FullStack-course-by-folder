#!/usr/bin/env bash
# What the lab prototype shows beyond its tests (Chapter 5.10 plan, probes P5, P12, P13):
# P5  two owners of the signal on the real startApp (p05-two-owners), each in a child;
# P13 a --cpu-prof of the lab app under load.mts, grouped by package (p15-lab-profile);
# P13b the production-deps test against today's package.json (it must fail);
# P12 the clinic case: the details route without its catch (p12-clinic).
# Throwaway copy as in mutants.sh; the live tree is not touched; children are signalled by
# pid inside the scripts. Usage from the repository root:
#   NM=<scratch folder> bash examples/5.10/plan-probes/lab-prototype/lab-extras.sh
set -u
source "$(dirname "$0")/copy-lib.sh"
make_copy
build
cd "$T"
echo "#### P5: who owns the signal"
timeout 120 node api-nest/dist/api-nest/bin/p05-two-owners.mjs
echo "#### P13: the lab app under load, --cpu-prof, busy time by package"
S=$(mktemp)
timeout 180 env SAMPLES="$S" node api-nest/dist/api-nest/bin/p15-lab-profile.mjs
cat "$S" >&2; rm -f "$S"
echo "#### P13b: the negative control of the production-deps test (the package.json as it is today)"
cp package.json package.json.lab
node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
delete p.dependencies["@nestjs/microservices"];
p.devDependencies["@nestjs/microservices"] = "12.8.0";
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");'
node --test api-nest/dist/api-nest/test/production-deps.test.mjs 2>&1 | grep -E "^ℹ (pass|fail)|^✖|imported by production code" | sed -E 's/ \([0-9.]+ms\)//' | sort -u | head -6
cp package.json.lab package.json
echo "#### P12: the details route without its catch"
sed -i 's/if (!(error instanceof ServiceUnavailableException)) throw error;/throw error;/' api-nest/src/observability/health-details.controller.mts
build
timeout 60 node api-nest/dist/api-nest/bin/p12-clinic.mjs
echo "leftover processes (must print nothing):"; pgrep -f "node .*$W" || true
