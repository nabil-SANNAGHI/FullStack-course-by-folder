#!/usr/bin/env bash
# file: examples/4.8/probe-config-validation.sh
# Runs the 4.8.3 examples twice. Run from the repository root (the printed commands
# are the ones typed there).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/config-issues.mts'
    timeout 60 node examples/4.8/config-issues.mts 2>&1
    echo '$ env -i PATH="$PATH" PORT=99999 API_TOKEN=hunter2 \'
    echo '    node examples/4.8/config-failfast.mts'
    env -i PATH="$PATH" PORT=99999 API_TOKEN=hunter2 \
      timeout 60 node examples/4.8/config-failfast.mts 2>&1
    echo "exit $?"
    echo '$ env -i PATH="$PATH" DATABASE_URL=postgres://db/acme PORT= \'
    echo '    API_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxx node examples/4.8/config-failfast.mts'
    env -i PATH="$PATH" DATABASE_URL=postgres://db/acme \
      API_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxx PORT= \
      timeout 60 node examples/4.8/config-failfast.mts 2>&1
    echo "exit $?"
  } > $out/config-validation-output$r.txt
done
diff $out/config-validation-output.txt $out/config-validation-output-run1.txt \
  && echo "config-validation: two runs identical"
