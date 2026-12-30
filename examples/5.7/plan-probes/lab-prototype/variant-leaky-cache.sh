#!/usr/bin/env bash
# P12: a caching decorator in front of an adapter, keyed by the ref only, against the
# adapter contract suite; then keyed by "<tenant>:<ref>". Works on a scratch copy made by
# apply-and-run.sh (KEEP=1); the live tree is not touched. Pays the "a cross-tenant leak
# through a shared cache" that Section 5.6.10 left for this chapter.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
LOG=$(mktemp); KEEP=1 bash "$HERE/apply-and-run.sh" > "$LOG" 2>&1
T=$(sed -n 's/^KEPT //p' "$LOG")
[ -d "$T" ] || { echo "no scratch copy"; exit 1; }
trap 'rm -rf "$T" "$LOG"' EXIT
cd "$T"
cat > api-nest/test/cached.test.mts <<'TS'
import type { SupplierOrder } from "acme-orders";
import { createMemoryAdapter } from "../src/data/memory-adapter.mts";
import type { OrderRepository, TenantSource } from "../src/data/order-repository.mts";
import { describeOrderRepository } from "./order-repository.suite.mts";

// A cache of get(): fast, and wrong when the key forgets the tenant.
function cached(inner: OrderRepository, key: (ref: string) => string): OrderRepository {
  const seen = new Map<string, SupplierOrder | undefined>();
  return {
    ...inner,
    async get(ref) {
      const k = key(ref);
      if (!seen.has(k)) seen.set(k, await inner.get(ref));
      return seen.get(k);
    },
    async put(order) { seen.delete(key(order.ref)); return inner.put(order); },
    async putAll(orders) { for (const o of orders) seen.delete(key(o.ref)); return inner.putAll(orders); },
  };
}
const leaky = (tenant: TenantSource) => cached(createMemoryAdapter({ tenant }), (ref) => ref);
const safe = (tenant: TenantSource) =>
  cached(createMemoryAdapter({ tenant }), (ref) => `${tenant()}:${ref}`);
describeOrderRepository("cache keyed by ref", async (_t, tenant) => ({ repository: leaky(tenant) }));
describeOrderRepository("cache keyed by tenant and ref", async (_t, tenant) => ({ repository: safe(tenant) }));
TS
node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | head -5
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
node --test api-nest/dist/api-nest/test/cached.test.mjs > run.log 2>&1
grep -E "^ℹ (tests|pass|fail)" run.log | tr '\n' ' '; echo
grep -E "^ *(✖|✔)" run.log | sed -E 's/ \([0-9.]+ms\)//' | sort -u | grep -v "failing tests"
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
