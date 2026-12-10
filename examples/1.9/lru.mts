// file: examples/1.9/lru.mts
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
