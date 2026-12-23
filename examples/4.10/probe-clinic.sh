#!/usr/bin/env bash
# file: examples/4.10/probe-clinic.sh
# Runs case 4 of the 4.10.13 clinic twice (broken and fixed, then the sampled sizes) and
# checks that no process and no .heapsnapshot file is left. Cases 1 to 3 reuse the saved
# files of 4.10.5, 4.10.6 and 4.10.8. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
for r in "" "-run1"; do
  { for mode in broken fixed; do
      echo "\$ env -u NODE_OPTIONS node --expose-gc examples/4.10/clinic-buffers.mts $mode"
      env -u NODE_OPTIONS timeout 60 node --expose-gc $out/clinic-buffers.mts $mode 2>&1
    done
  } > $out/clinic-buffers-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node --expose-gc examples/4.10/clinic-buffers.mts \\"
    echo "    broken --samples"
    env -u NODE_OPTIONS timeout 60 node --expose-gc $out/clinic-buffers.mts broken \
      --samples 2>&1
  } > $out/clinic-buffers-samples$r.txt
done
leftovers=$out/clinic-leftovers-output.txt
echo "\$ pgrep -f '^[^ ]*node .*examples/4.10/'; find . -name '*.heapsnapshot'" > $leftovers
{ pgrep -f '^[^ ]*node .*examples/4.10/' || echo "no process left"
  find . -name '*.heapsnapshot' -not -path './node_modules/*' | grep . \
    || echo "no .heapsnapshot file"; } >> $leftovers
cp $leftovers $out/clinic-leftovers-output-run1.txt
