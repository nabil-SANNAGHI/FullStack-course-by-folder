#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-authz.sh
# Usage: bash examples/3.6/actions-app/probe-authz.sh   (after `npm run build` here)
# Reads the hidden fields of /authz, then replays them with a changed bound value,
# as curl would send a form without a browser. State is in memory, so the order
# of the steps matters; the server restarts on every run.
set -u
cd "$(dirname "$0")"
trap 'pkill -f next-server; true' EXIT
log=$(mktemp)
npx next start -p 3170 >"$log" 2>&1 &
until curl -s -o /dev/null "http://localhost:3170/authz"; do sleep 0.5; done
url=http://localhost:3170/authz

fields() { # prints the hidden fields of one form (id: unchecked or checked)
  curl -s "$url" | grep -o "<form id=\"$1\".*" | sed 's#</form>.*##' |
    grep -o '<input type="hidden"[^>]*>' | sed 's/&quot;/"/g' |
    sed 's/\(\\\?"id":"[0-9a-f]\{10\}\)[0-9a-f]*/\1.../'
}
state() { curl -s "$url" | grep -o '<p id="state">[^<]*' | sed 's/.*>/state: /'; }
forge() { # forge <form id> <order id> [cookie]: replay the form with another order
  local form=$1 order=$2 cookie=${3:-} n meta
  n=$(curl -s "$url" | grep -o "<form id=\"$form\".*" | grep -o 'ACTION_REF_[0-9]*' |
    head -1 | sed 's/ACTION_REF_//')
  meta=$(curl -s "$url" | grep -o "<form id=\"$form\".*" | sed 's#</form>.*##' |
    grep -o "name=\"[$]ACTION_$n:0\" value=\"[^\"]*\"" | sed 's/.*value="//;s/"$//' |
    sed 's/&quot;/"/g')
  curl -s -o /dev/null -w 'POST -> %{http_code}\n' ${cookie:+-H "Cookie: $cookie"} \
    -F "\$ACTION_REF_$n=" -F "\$ACTION_$n:0=$meta" -F "\$ACTION_$n:1=[\"$order\"]" "$url"
}

echo '$ curl -s localhost:3170/authz   # the hidden fields of the unchecked form'
fields unchecked
state
echo '$ forge unchecked form: bound value o-1 replaced by o-2, no cookie'
forge unchecked o-2
state
echo '$ forge checked form: o-1 replaced by o-2, no cookie'
forge checked o-2
state
echo '$ forge checked form: o-3 (acme, owner cy) as ada'
forge checked o-3 "session=tok-ada"
state
echo '$ forge checked form: o-2 (globex) as ada, with a forged tenant=globex cookie'
forge checked o-2 "session=tok-ada; tenant=globex"
state
echo '$ forge checked form: o-1 (ada own order) as ada'
forge checked o-1 "session=tok-ada"
state
echo '$ grep -E "cancel(Un)?[Cc]hecked" server.log'
grep -E 'cancel(Un)?[Cc]hecked' "$log"
