#!/usr/bin/env bash
# file: examples/5.3/probe-nest-application.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.3; run it to re-save them, then read `git diff`.
# Section 5.3.4: runs the Nest application examples and the CLI scaffold twice and diffs
# the runs. Run from the repository root (needs network for the pinned @nestjs/cli).
# Nothing listens beyond port 0; every run has a timeout; the scaffold goes to a
# mktemp -d folder that is removed on exit; pids, times and +Nms suffixes are cut.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.3
cli="node scripts/run-nest-example.mjs"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
scaffold() {
  echo '$ npx @nestjs/cli@12.1.0 new demo-app --package-manager npm --skip-git \'
  echo '    --skip-install --strict'
  (cd "$tmp" && rm -rf demo-app \
    && timeout 240 npx --yes @nestjs/cli@12.1.0 new demo-app --package-manager npm \
      --skip-git --skip-install --strict >/dev/null 2>&1)
  cd "$tmp/demo-app" || exit 1
  echo "$(find . -type f | wc -l) files:"
  find . -type f | sed 's|^\./||' | sort | paste -sd' ' | fold -s -w 88 | sed 's/ $//'
  echo '$ cat CLAUDE.md; wc -l AGENTS.md'
  cat CLAUDE.md; wc -l < AGENTS.md
  echo '$ grep -o "once per conversation, to run .*" AGENTS.md'
  grep -o "once per conversation, to run .*" AGENTS.md | sed 's/ in the project.*//'
  echo '$ grep -nE "observe|instrument" src/main.ts src/app.module.ts'
  grep -nE "observe'|ObserveModule.forRoot|instrument:" \
    src/main.ts src/app.module.ts
  grep -no "Sign up at [^,]*" src/app.module.ts
  echo '$ grep -n "private readonly\|from ." src/app.controller.ts'
  grep -n "private readonly\|from '\./" src/app.controller.ts
  echo '$ node -e (package.json and tsconfig.json keys)'
  node -e '
    const read = (f) => JSON.parse(require("fs").readFileSync(f, "utf8"));
    const p = read("package.json"), c = read("tsconfig.json").compilerOptions;
    console.log("type", p.type);
    console.log("scripts", p.scripts.build, "|", p.scripts.start, "|", p.scripts.test);
    console.log("target", c.target, "| module", c.module, "| rootDir", c.rootDir);
    console.log("experimentalDecorators", c.experimentalDecorators,
      "| emitDecoratorMetadata", c.emitDecoratorMetadata);
  '
  cd - >/dev/null
}
for r in "" "-run1"; do
  for name in first-app adapter notifier-fails; do
    { echo "\$ $cli examples/5.3/$name.mts"
      timeout 120 $cli examples/5.3/$name.mts 2>&1
    } > $out/$name-output$r.txt
  done
  { echo "\$ $cli examples/5.3/abort-default.mts"
    timeout 120 $cli examples/5.3/abort-default.mts 2>&1
    echo "exit $?"
  } > $out/abort-default-output$r.txt
  { echo "\$ $cli examples/5.3/boot-log.mts"
    NO_COLOR=1 timeout 120 $cli examples/5.3/boot-log.mts 2>&1 \
      | sed -E 's/^\[Nest\] +[0-9]+ +- .*(AM|PM) +/  /; s/ \+[0-9]+ms$//'
  } > $out/boot-log-output$r.txt
  scaffold > $out/cli-scaffold-output$r.txt 2>&1
done
for base in first-app adapter notifier-fails abort-default boot-log cli-scaffold; do
  diff $out/$base-output.txt $out/$base-output-run1.txt && echo "$base: two runs identical"
done
rm -rf examples/dist
rm -rf "$tmp"
[ -e "$tmp" ] && echo "scaffold folder left" || echo "scaffold folder removed"
pgrep -f '^[^ ]*node .*examples/5.3/' || true   # prints nothing when none is left
