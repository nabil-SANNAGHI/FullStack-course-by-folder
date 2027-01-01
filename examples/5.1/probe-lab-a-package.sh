#!/usr/bin/env bash
# file: examples/5.1/probe-lab-a-package.sh
# WARNING: overwrites lab-a-package-output.txt and its -run1 twin in examples/5.1.
# Lab A's changes to acme-orders/package.json (read from the file) and the size of the
# lockfile change against the commit before the lab (db8c469, Section 5.1.10), then the
# packages that lost their dev flag (`devOptional` or production). Run from the
# repository root.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.1
for r in "" "-run1"; do
  {
    echo '$ node examples/5.1/lab-a-package.mts'
    node --disable-warning=ExperimentalWarning $out/lab-a-package.mts
    echo '$ git diff --shortstat db8c469 -- acme-orders/package-lock.json'
    git diff --shortstat db8c469 -- acme-orders/package-lock.json
    echo '$ # packages in the lockfile before and after, and those that lost "dev": true'
    git show db8c469:acme-orders/package-lock.json > "$out/.lock-old.json"
    node -e '
const fs = require("fs");
const o = JSON.parse(fs.readFileSync(process.argv[1])).packages;
const n = JSON.parse(fs.readFileSync("acme-orders/package-lock.json")).packages;
console.log(`before ${Object.keys(o).length}, after ${Object.keys(n).length}`);
const lost = Object.keys(o).filter((k) => o[k].dev && !n[k].dev);
const names = (flag) => lost.filter((k) => !!n[k].devOptional === flag)
  .map((k) => k.replace("node_modules/", "")).join(", ");
console.log("lost dev, now devOptional:", names(true));
console.log("lost dev, now production:", names(false));' "$out/.lock-old.json"
    rm -f "$out/.lock-old.json"
  } > $out/lab-a-package-output$r.txt 2>&1
done
diff $out/lab-a-package-output.txt $out/lab-a-package-output-run1.txt && echo identical
cat $out/lab-a-package-output.txt
