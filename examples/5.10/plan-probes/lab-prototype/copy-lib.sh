# Sourced by mutants.sh: make_copy builds the throwaway copy of acme-orders with the
# prototype overlaid (as apply-and-run.sh does) and sets T (the copy) and W (its parent,
# which holds the sibling course/ folder); build compiles api-nest without type checks.
make_copy() {
  HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  ROOT=$(cd "$HERE/../../../.." && pwd)
  source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
  OWN=""
  if [ -z "${NM:-}" ]; then NM=$(bash "$ROOT/examples/5.10/plan-probes/install-scratch.sh"); OWN=$NM; fi
  W=$(mktemp -d); T=$W/acme-orders; mkdir -p "$T" "$W/course"
  trap 'rm -rf "$W"; [ -z "$OWN" ] || rm -rf "$OWN"' EXIT
  for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
  rm -rf "$T/api-nest/dist"
  cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/package-lock.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
  cp "$ROOT/course/versions.md" "$W/course/versions.md"
  ln -s "$NM/node_modules" "$T/node_modules"
  (cd "$T" && node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
delete p.devDependencies["@nestjs/microservices"];
p.dependencies["@nestjs/microservices"] = "12.8.0";
p.dependencies["@nestjs/terminus"] = "12.2.1";
p.devDependencies["@nestjs/platform-fastify"] = "12.8.0";
p.devDependencies["fastify"] = "5.12.10";
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");')
  (cd "$HERE" && find . -name '*.txt' -not -name 'README*') | while read -r f; do
    mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
  done
}
build() { (cd "$T" && rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck); }
