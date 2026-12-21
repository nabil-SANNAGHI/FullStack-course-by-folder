#!/usr/bin/env bash
# file: examples/4.5/probe-forms.sh
# Runs the 4.5.2 examples twice. The 256 MiB file is made in a scratch folder
# outside the repository and removed. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
big_dir=$(mktemp -d)
big="$big_dir/zeros.bin"
head -c 268435456 /dev/zero > "$big"
for mode in sync promise callback promisify stream; do
  for r in "" "-run1"; do
    env -u NODE_OPTIONS timeout 60 node examples/4.5/forms.mts "$mode" "$big" \
      > examples/4.5/forms-$mode-output$r.txt 2>&1
  done
done
rm -rf "$big_dir"
for r in "" "-run1"; do
  timeout 60 node examples/4.5/conventions.mts \
    > examples/4.5/conventions-output$r.txt 2>&1
done
diff examples/4.5/conventions-output.txt examples/4.5/conventions-output-run1.txt \
  && echo "conventions: two runs identical"
