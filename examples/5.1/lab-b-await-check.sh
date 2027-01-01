#!/usr/bin/env bash
# file: examples/5.1/lab-b-await-check.sh
# The one Lab B mutant that is equivalent for a reason a run can show (Section 5.1.12):
# serve-express.mts with and without the `await` before startApp, on a start that
# crashes (a store folder below a file). Prints the origin the crash handler logged and
# the exit code of each. The edited copy lives in a temporary folder inside acme-orders
# (so its imports resolve) that is removed on every exit. Run from the repository root.
# It WRITES inside the tracked tree while it runs: never run it beside `npm test`.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
tmp=$(mktemp -d)
mutant=acme-orders/api-express/bin/mutant-await.mts
trap 'rm -rf "$tmp" "$mutant"' EXIT
echo x > "$tmp/a-file"
sed 's/^await startApp/startApp/' acme-orders/api-express/bin/serve-express.mts > $mutant
echo '$ bash examples/5.1/lab-b-await-check.sh'
for file in acme-orders/api-express/bin/serve-express.mts $mutant; do
  out=$(env PATH="$PATH" API_TOKEN=tok_fake1_abcdefghijklmnop DATA_DIR="$tmp/a-file/orders" \
    PORT=3702 timeout 20 node $file)
  status=$?
  origin=$(echo "$out" | grep -oE '"origin":"[A-Za-z]+"' | head -n 1)
  echo "$(basename $file): exit $status, $origin"
done
