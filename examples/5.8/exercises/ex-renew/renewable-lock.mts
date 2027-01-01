// file: examples/5.8/exercises/ex-renew/renewable-lock.mts
// Exercise: renew a lease (Section 5.8.6). The memory lock of Section 5.8.6 with a
// `renew` on its lease, so a run that outlasts its time to live can ask for more time.
import { randomUUID } from "node:crypto";
import type {
  JobLock, Lease,
} from "../../../../acme-orders/api-nest/src/jobs/job-lock.mts";

export interface RenewableLease extends Lease {
  renew(ttlMs: number): Promise<boolean>;
}

export interface RenewableLock extends JobLock {
  acquire(name: string, ttlMs: number): Promise<RenewableLease | undefined>;
}

// 1. Write `renew(ttlMs)`. It moves the expiry to `now() + ttlMs` and answers true, but
//    only while the lease is still this one: the holder is still this holder and the
//    expiry has not passed (a lease whose time ran out is lost, even if nobody has
//    taken the name yet). Otherwise it answers false and changes nothing. A renewal
//    never changes the lock of another holder.
export function createRenewableLock(now: () => number = Date.now): RenewableLock {
  const held = new Map<string, { holder: string; expiresAt: number }>();
  return {
    async acquire(name, ttlMs) {
      const current = held.get(name);
      if (current !== undefined && current.expiresAt > now()) return undefined;
      const holder = randomUUID();
      held.set(name, { holder, expiresAt: now() + ttlMs });
      return {
        async release() {
          if (held.get(name)?.holder === holder) held.delete(name);
        },
        async renew(extraMs) {
          void extraMs;
          return false;
        },
      };
    },
  };
}
