// file: acme-orders/src/lib/lock.mts
// A per-key lock inside one process: one holder per key at a time, while other keys
// go ahead. Across processes, a database or Redis lock does this (Chapters 6.7, 6.12).

// The lease `await using` releases: proof that you hold the key for now.
export interface LockLease extends AsyncDisposable {
  readonly key: string;
}

export class KeyedLock {
  // per key: the promise the next acquirer waits for (the last holder's release)
  #tails = new Map<string, Promise<void>>();

  isLocked(key: string): boolean {
    return this.#tails.has(key);
  }

  async acquire(key: string, signal?: AbortSignal): Promise<LockLease> {
    signal?.throwIfAborted();
    const previous = this.#tails.get(key) ?? Promise.resolve(); // free: no wait
    const turn = Promise.withResolvers<void>(); // resolved when this holder is done
    this.#tails.set(key, turn.promise); // the next acquirer queues behind us
    let released = false;
    const release = (): void => {
      if (released) return; // a second release does nothing
      released = true;
      // nobody queued behind us: drop the entry, so the map does not keep growing
      if (this.#tails.get(key) === turn.promise) this.#tails.delete(key);
      turn.resolve(); // the next waiter's turn
    };
    try {
      await waitUnlessAborted(previous, signal);
    } catch (error: unknown) {
      previous.then(release); // given up: pass the turn on when it comes
      throw error;
    }
    return {
      key,
      // async because a real lock's release is a network call; callers write
      // `await using` from the start
      async [Symbol.asyncDispose](): Promise<void> {
        release();
      },
    };
  }
}

// Resolves with `promise`, or rejects with signal.reason if the signal aborts first.
// `promise` never rejects here: it is a holder's turn.
function waitUnlessAborted(promise: Promise<void>, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = (): void => reject(signal?.reason);
    signal?.addEventListener("abort", onAbort, { once: true });
    promise.then(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    });
  });
}
