#!/usr/bin/env bash
# Hand-written mutants of the lab prototype (a forecast, not the lab's mutation run).
# Usage: bash mutants.sh   (builds its own scratch copy through apply-and-run.sh KEEP=1 and
# removes it at the end). One mutant at a time, serial, `timeout 120` each; "killed" means
# the Nest test run failed (or hung, then "hang"), "SURVIVED" means every test passed.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../../.." && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
LOG=$(mktemp); KEEP=1 bash "$HERE/apply-and-run.sh" > "$LOG" 2>&1
T=$(sed -n 's/^KEPT //p' "$LOG")
[ -d "$T" ] || { echo "no scratch copy"; exit 1; }
trap 'rm -rf "$T" "$LOG"' EXIT
cd "$T"
mutate() { # mutate ID FILE 'old' 'new'
  local id=$1 file=$2 old=$3 new=$4
  cp "$file" "$file.orig"
  if ! OLD="$old" NEW="$new" python3 - "$file" <<'PY'
import os, sys
p = sys.argv[1]; s = open(p).read(); o = os.environ["OLD"]; n = os.environ["NEW"]
if o not in s: sys.exit(3)
open(p, "w").write(s.replace(o, n, 1))
PY
  then echo "$id: pattern not found"; mv "$file.orig" "$file"; return; fi
  node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck 2>/dev/null
  timeout 120 node --test "api-nest/dist/api-nest/**/*.test.mjs" > run.log 2>&1
  local code=$?
  local failed; failed=$(grep -E '^ℹ fail' run.log | grep -oE '[0-9]+')
  if [ $code -eq 124 ]; then echo "$id: hang"
  elif [ "${failed:-0}" != "0" ] || [ $code -ne 0 ]; then echo "$id: killed ($failed failing)"
  else echo "$id: SURVIVED"; fi
  mv "$file.orig" "$file"
}
S=api-nest/src
mutate M01 $S/tenant/tenant-orders.mts 'this.store.get(`${this.context.current()}:${ref}`)' 'this.store.get(ref)'
mutate M02 $S/tenant/tenant-orders.mts '{ ...order, ref: `${this.context.current()}:${order.ref}` }' 'order'
mutate M03 $S/tenant/tenant-orders.mts 'if (row.ref.startsWith(prefix)) {' 'if (true) {'
mutate M04 $S/tenant/tenant-orders.mts 'const prefix = `${this.context.current()}:`;' 'const prefix = `${this.context.current()}`;'
mutate M05 $S/tenant/tenant-orders.mts 'ref: row.ref.slice(prefix.length)' 'ref: row.ref'
mutate M06 $S/tenant/tenant-orders.mts 'found === undefined ? undefined : { ...found, ref }' 'found'
mutate M07 $S/tenant/tenant.guard.mts 'claimed !== undefined && claimed !== tenantId' 'false'
mutate M08 $S/tenant/tenant.guard.mts '!this.settings.has(tenantId)' 'false'
mutate M09 $S/tenant/tenant.guard.mts 'this.context.resolve(tenantId);' ''
mutate M10 $S/tenant/tenant.guard.mts 'this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)' 'false'
mutate M11 $S/tenant/tenant-context.mts 'if (id === undefined) throw new TenantNotResolvedError();' 'if (id === undefined) return "unknown";'
mutate M12 $S/tenant/tenant-context.mts 'if (box.id !== undefined) throw new Error("the tenant is already resolved");' ''
mutate M13 $S/tenant/tenant-settings.mts '(this.known[id] ?? {})' '{}'
mutate M14 $S/pipeline/timeout.interceptor.mts 'this.settings.current().timeoutMs ?? this.ms' 'this.ms'
mutate M15 $S/pipeline/app-exception.filter.mts 'this.tenant.peek() ?? "unresolved"' '"unresolved"'
mutate M16 $S/core/core.module.mts 'skipProcessEnv: true' 'skipProcessEnv: false'
mutate M17 $S/config/namespaces.mts '"t-globex": { timeoutMs: 25_000 }' '"t-globex": { timeoutMs: 1 }'
mutate M18 $S/tenant/tenant.module.mts 'consumer.apply(TenantBox).forRoutes("{*splat}");' ''
mutate M19 $S/auth/stub-session.mts '["tok-gus", { tenantId: "t-globex"' '["tok-gus", { tenantId: "t-acme"'
mutate M20 $S/tenant/tenant-orders.mts 'storeRepository(store, () => this.exportLines())' 'storeRepository(store, lines)'
mutate M21 $S/pipeline/pipeline.module.mts "{ provide: APP_GUARD, useExisting: TenantGuard }," ""
mutate M22 $S/config/namespaces.mts 'TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/' 'TENANT_ID = /^[a-z][a-z0-9.-]{0,31}$/'
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
