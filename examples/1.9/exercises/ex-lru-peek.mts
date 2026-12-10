// file: examples/1.9/exercises/ex-lru-peek.mts
// Starter for the exercise "Guided: peek and resize" (Section 1.9.9): a copy of
// examples/1.9/lru.mts with a demo at the end. Copy this file to
// examples/1.9/solutions/ex-lru-peek.mts and extend it there.
// A bounded cache with least-recently-used (LRU) eviction. Keys are strings and
// values numbers; Section 1.11.9 makes the key and value types parameters.
export interface CacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
}

export class LruCache {
  readonly capacity: number;
  // A Map iterates in insertion order (Section 1.5.3): oldest first, newest last.
  readonly #entries = new Map<string, number>();
  #hits = 0;
  #misses = 0;
  #evictions = 0;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError(`capacity must be a whole number above 0: ${capacity}`);
    }
    this.capacity = capacity;
  }

  get size(): number {
    return this.#entries.size;
  }

  get(key: string): number | undefined {
    const value = this.#entries.get(key);
    if (value === undefined) {
      this.#misses += 1; // a miss: the key is not cached
      return undefined;
    }
    this.#hits += 1; // a hit: the key is cached
    this.#entries.delete(key); // delete and set again: the key becomes the newest
    this.#entries.set(key, value);
    return value;
  }

  // has() only answers; it counts nothing and does not make the key newer.
  has(key: string): boolean {
    return this.#entries.has(key);
  }

  set(key: string, value: number): void {
    this.#entries.delete(key);
    this.#entries.set(key, value);
    if (this.#entries.size > this.capacity) {
      // The first key is the least recently used one. next() returns { value, done }
      // (Section 1.5.4); done is false here because the Map is not empty.
      const oldest = this.#entries.keys().next();
      if (!oldest.done) {
        // Inside the if, TypeScript knows value is a string (Section 1.10.4).
        this.#entries.delete(oldest.value); // eviction
        this.#evictions += 1;
      }
    }
  }

  keys(): string[] {
    return [...this.#entries.keys()]; // least recently used first
  }

  stats(): CacheStats {
    return { hits: this.#hits, misses: this.#misses, evictions: this.#evictions };
  }
}

// Demo. In your copy, move these lines to ex-lru-peek-demo.mts, so a test can import
// the module without printing (Section 1.3.14).
// A dashboard only looks at "acme", yet get() makes it the newest key and counts a
// hit, so "bolt" is evicted instead.
const cache = new LruCache(3);
cache.set("acme", 100);
cache.set("bolt", 200);
cache.set("core", 300);
cache.get("acme"); // only a look
cache.set("dyne", 400);
console.log("keys:", cache.keys());
console.log("stats:", cache.stats());
