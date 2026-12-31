// file: examples/5.8/job-lock.mts
// The JobLock port and two adapters (Section 5.8.6; the lab prototype's file, with
// `acquire` as D322 names it). A lock that elects one runner among the instances of
// the app is a lease: a name, a holder and an expiry. `acquire` never waits: it answers
// with the lease or `undefined`, because a run that finds the lock taken should skip.
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export interface Lease {
  release(): Promise<void>;
}

export interface JobLock {
  acquire(name: string, ttlMs: number): Promise<Lease | undefined>;
}

// One process only: it stops two runs on this instance, never two instances.
export function createMemoryLock(now: () => number = Date.now): JobLock {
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
      };
    },
  };
}

const ACQUIRE = `INSERT INTO job_locks (name, holder, expires_at)
  VALUES (:name, :holder, :expires)
  ON CONFLICT (name) DO UPDATE
    SET holder = excluded.holder, expires_at = excluded.expires_at
    WHERE job_locks.expires_at <= :now
  RETURNING holder`;

// Every instance opens the same file: SQLite runs one writer at a time, so the single
// INSERT ... ON CONFLICT statement above is the whole election (SQL is Chapter 6.2).
export function createSqliteLock(
  db: DatabaseSync,
  now: () => number = Date.now,
): JobLock {
  db.exec(`CREATE TABLE IF NOT EXISTS job_locks (
    name TEXT PRIMARY KEY, holder TEXT NOT NULL, expires_at INTEGER NOT NULL) STRICT`);
  const take = db.prepare(ACQUIRE);
  const free = db.prepare("DELETE FROM job_locks WHERE name = ? AND holder = ?");
  return {
    async acquire(name, ttlMs) {
      const holder = randomUUID();
      const at = now();
      const row = take.get({ name, holder, expires: at + ttlMs, now: at });
      if (row === undefined) return undefined;
      return {
        async release() {
          free.run(name, holder); // a lease that expired and was taken is not ours
        },
      };
    },
  };
}
