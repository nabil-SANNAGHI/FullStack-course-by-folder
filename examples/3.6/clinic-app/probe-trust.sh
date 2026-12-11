#!/usr/bin/env bash
# file: examples/3.6/clinic-app/probe-trust.sh
# Usage: bash examples/3.6/clinic-app/probe-trust.sh   (it builds first)
# Mistakes 4 and 5 of Section 3.6.12: a trusted hidden field and a missing
# authorisation check. Replays the forms with curl, changing what a browser sent.
set -u
source "$(dirname "$0")/clinic-lib.sh"
build_quiet
start

echo "# 4. a trusted hidden field"
trusting=$(actionid /trust trusting)
checked=$(actionid /trust checked)
say "curl -s localhost:$PORT/trust" "| grep -o '<input type=\"hidden\" name=\"[a-zA-Z]*\" value=\"[^\"]*\"'"
curl -s "$BASE/trust" | grep -o '<input type="hidden" name="[a-zA-Z]*" value="[^"]*"'
echo "# hidden price replaced, trusting action"
say "curl -s -o /dev/null -w '%{http_code}\\n' -F '\$ACTION_ID_...='" "-F sku=mug-01 -F priceCents=1 localhost:$PORT/trust"
curl -s -o /dev/null -w '%{http_code}\n' -F "$trusting=" -F sku=mug-01 -F priceCents=1 "$BASE/trust"
echo "# hidden price replaced, action that looks the price up"
say "curl -s -o /dev/null -w '%{http_code}\\n' -F '\$ACTION_ID_...='" "-F sku=mug-01 -F priceCents=1 localhost:$PORT/trust"
curl -s -o /dev/null -w '%{http_code}\n' -F "$checked=" -F sku=mug-01 -F priceCents=1 "$BASE/trust"
state

echo "# 5. a guarded page, an unguarded action"
staff="session=tok-staff"
say "curl -s localhost:$PORT/admin | grep -o 'Staff only' | head -1"
curl -s "$BASE/admin" | grep -o 'Staff only' | head -1
say "curl -s -H 'Cookie: session=tok-staff' localhost:$PORT/admin" "| grep -o '<form id=\"[a-z]*\"'"
curl -s -H "Cookie: $staff" "$BASE/admin" | grep -o '<form id="[a-z]*"'
unchecked=$(actionid /admin unchecked "$staff")
safe=$(actionid /admin checked "$staff")
echo "# no cookie, action that checks"
say "curl -s -o /dev/null -w '%{http_code}\\n' -F '\$ACTION_ID_...='" "-F sku=mug-01 localhost:$PORT/admin"
curl -s -o /dev/null -w '%{http_code}\n' -F "$safe=" -F sku=mug-01 "$BASE/admin"
state
echo "# no cookie, action that does not check"
say "curl -s -o /dev/null -w '%{http_code}\\n' -F '\$ACTION_ID_...='" "-F sku=mug-01 localhost:$PORT/admin"
curl -s -o /dev/null -w '%{http_code}\n' -F "$unchecked=" -F sku=mug-01 "$BASE/admin"
state
