#!/usr/bin/env bash
# Plan probe 10 (Chapter 5.3): run the Nest CLI once in a temporary folder and list what
# it generates. Nothing is kept: the folder is removed on exit. Usage, from the repository
# root:  bash examples/5.3/plan-probes/cli-scaffold.sh [OUTFILE]
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${1:-$HERE/10-cli-scaffold-output.txt}
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
cd "$T"
{
  echo '$ npx @nestjs/cli@12.1.0 new demo-app --package-manager npm --skip-git --skip-install --strict'
  timeout 240 npx --yes @nestjs/cli@12.1.0 new demo-app --package-manager npm --skip-git \
    --skip-install --strict 2>&1 | grep -E "^CREATE" | sed -E 's/ \([0-9]+ bytes\)//'
  cd demo-app
  echo '$ find . -type f | sort'; find . -type f | sort
  for f in src/app.module.ts src/main.ts src/app.controller.ts nest-cli.json tsconfig.build.json; do
    echo "\$ cat $f"; cat "$f"
  done
  echo '$ tsconfig.json: compilerOptions'
  node -e 'const c=JSON.parse(require("fs").readFileSync("tsconfig.json","utf8")).compilerOptions;
    for (const k of ["module","target","experimentalDecorators","emitDecoratorMetadata","isolatedModules","strict","rootDir","outDir","types"]) console.log(k, JSON.stringify(c[k]))'
  echo '$ package.json: type, dependencies, scripts.build/start'
  node -e 'const p=JSON.parse(require("fs").readFileSync("package.json","utf8"));
    console.log("type", p.type); console.log("dependencies", JSON.stringify(p.dependencies));
    console.log("build", p.scripts.build, "| start", p.scripts.start, "| start:prod", p.scripts["start:prod"])'
} > "$OUT" 2>&1
