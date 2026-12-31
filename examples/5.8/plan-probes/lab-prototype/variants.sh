#!/usr/bin/env bash
# Variants of the lab prototype that show the hazards the chapter teaches (P9a to P9e).
# Each variant edits ONE file of the throwaway copy, rebuilds, runs the named test files and
# prints the counts and the failing tests; the live tree is not touched. Usage, from the
# repository root: NM=<scratch> bash examples/5.8/plan-probes/lab-prototype/variants.sh
set -u
source "$(dirname "$0")/copy-lib.sh"
make_copy
J=api-nest/src/jobs
edit() { python3 - "$T/$1" "$2" "$3" <<'PY'
import sys
p, old, new = sys.argv[1:4]
s = open(p).read()
assert old in s, "pattern not found: " + old[:40]
open(p, "w").write(s.replace(old, new, 1))
PY
}
restore() { cp "$HERE/$1.txt" "$T/${1}"; }
echo "== base (the prototype itself)"; build; run_tests memory-queue imports order-stored jobs-shutdown

echo "== P9a: a queue that starts each job from add() runs it inside the producer's context"
edit $J/memory-queue.mts '  const loops = Array.from({ length: options.concurrency }, async () => {
    for (let job = await take(); job !== undefined; job = await take()) await run(job);
  });' '  let running = 0;
  const pump = (): void => {
    while (running < options.concurrency && waiting.length > 0) {
      const job = waiting.shift() as Entry;
      running += 1;
      void run(job).finally(() => { running -= 1; pump(); });
    }
  };
  const loops: Promise<void>[] = [];'
edit $J/memory-queue.mts '      wakers.shift()?.();
      return' '      pump();
      return'
build; run_tests memory-queue
echo "   ... and a processor that forgets runAsTenant still passes the HTTP tests:"
edit $J/import.processor.mts 'return runAsTenant(this.tenants, data.tenant, async () => {
      const parsed = [];' 'return (async () => {
      const parsed = [];'
edit $J/import.processor.mts '      return { stored: parsed.length };
    });' '      return { stored: parsed.length };
    })();'
build; run_tests imports
restore $J/memory-queue.mts
echo "   ... while the long-lived worker loops of the prototype find the missing tenant:"
build; run_tests imports
restore $J/import.processor.mts

echo "== P9b: the claim recorded after the await: twenty requests, one key"
edit $J/imports.service.mts '    this.claims.set(claimKey, { id, fingerprint }); // no await since the check above
    try {
      await this.queue.add<ImportJob>("import-orders", { tenant, rows: body.rows },
        { jobId: id });
    } catch (error: unknown) {
      this.claims.delete(claimKey); // nothing was queued: the client may retry
      throw error;
    }' '    await this.queue.add<ImportJob>("import-orders", { tenant, rows: body.rows },
      { jobId: id });
    this.claims.set(claimKey, { id, fingerprint });'
build; run_tests imports
restore $J/imports.service.mts

echo "== P9c: drain() that reads two counters between the hand-off (the first draft)"
edit $J/memory-queue.mts '    if (pending > 0) return;
' '    if (waiting.length > 0 || running > 0) return;
'
edit $J/memory-queue.mts '      if (pending === 0) return;
      await' '      if (waiting.length === 0 && running === 0) return;
      await'
edit $J/memory-queue.mts '  let pending = 0;' '  let running = 0;
  let pending = 0;'
edit $J/memory-queue.mts '    record.state = "active";
    try {' '    record.state = "active";
    running += 1;
    try {'
edit $J/memory-queue.mts '      pending -= 1;
      notifyIdle();' '      pending -= 1;
      running -= 1;
      notifyIdle();'
build; run_tests memory-queue
restore $J/memory-queue.mts

echo "== P9d: the queue closed in beforeApplicationShutdown, after the database is closed"
edit $J/jobs.module.mts 'implements OnModuleDestroy {' 'implements BeforeApplicationShutdown {'
edit $J/jobs.module.mts 'import type { DynamicModule, OnModuleDestroy }' 'import type { BeforeApplicationShutdown, DynamicModule }'
edit $J/jobs.module.mts '  async onModuleDestroy(): Promise<void> {' '  async beforeApplicationShutdown(): Promise<void> {'
build; run_tests jobs-shutdown
restore $J/jobs.module.mts

echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
