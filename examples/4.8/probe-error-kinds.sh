#!/usr/bin/env bash
# file: examples/4.8/probe-error-kinds.sh
# Runs the 4.8.4 example twice and saves the output, then lists what the v26.x docs
# say about errors. Needs network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/error-kinds.mts'
    timeout 60 node examples/4.8/error-kinds.mts 2>&1
  } > $out/error-kinds-output$r.txt
done
diff $out/error-kinds-output.txt $out/error-kinds-output-run1.txt \
  && echo "error-kinds: two runs identical"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/errors.json" \
  "https://nodejs.org/docs/latest-v26.x/api/errors.json" || exit 1
for r in "" "-run1"; do
  { echo '$ node -e ... errors.json (docs/latest-v26.x/api)'
    DIR="$dir" node -e '
const text = JSON.stringify(JSON.parse(require("node:fs")
  .readFileSync(process.env.DIR + "/errors.json", "utf8")));
for (const word of ["operational", "programmer", "cause"]) {
  console.log(word, "mentions:", text.split(word).length - 1);
}
'
  } > $out/error-docs-output$r.txt
done
diff $out/error-docs-output.txt $out/error-docs-output-run1.txt && echo "docs: identical"
