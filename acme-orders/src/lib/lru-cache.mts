// file: acme-orders/src/lib/lru-cache.mts
// A bounded cache of tenant price lists with least-recently-used (LRU) eviction
// (Section 1.9.3). A Map iterates in insertion order (Section 1.5.3), so the first key
// is the least recently used one. Concrete types until Chapter 1.11 makes the key and
// value types parameters.

// One tenant's prices: SKU -> unit price in integer minor units (Section 1.4.5).
// ReadonlyMap is TypeScript's type for a Map without set, delete and clear.
export type PriceList = ReadonlyMap<string, number>;

export interface CacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
}

export class LruCache {
  readonly capacity: number;
  readonly #entries = new Map<string, PriceList>(); // oldest first, newest last
  #hits = 0;
  #misses = 0;
  #evictions = 0;

  constructor(capacity: number) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      throw new RangeError(`capacity must be a positive whole number: ${capacity}`);
    }
    this.capacity = capacity;
  }

  get size(): number {
    return this.#entries.size;
  }

  // A hit makes the key the newest; a miss is counted and returns undefined.
  get(key: string): PriceList | undefined {
    const value = this.#entries.get(key);
    if (value === undefined) {
      this.#misses += 1;
      return undefined;
    }
    this.#hits += 1;
    this.#entries.delete(key); // delete and set again: the key moves to the end
    this.#entries.set(key, value);
    return value;
  }

  set(key: string, value: PriceList): void {
    this.#entries.delete(key); // an existing key moves to the end, not evicting
    this.#entries.set(key, value);
    if (this.#entries.size > this.capacity) {
      const oldest = this.#entries.keys().next(); // { value, done } (Section 1.5.4)
      if (!oldest.done) {
        // Inside the if, TypeScript knows value is a string (Chapter 1.10).
        this.#entries.delete(oldest.value);
        this.#evictions += 1;
      }
    }
  }

  // Returns the cached list, or calls load once, keeps the result and returns it.
  getOrLoad(key: string, load: (key: string) => PriceList): PriceList {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const loaded = load(key);
    this.set(key, loaded);
    return loaded;
  }

  // For a price change: the next getOrLoad loads the new list.
  delete(key: string): boolean {
    return this.#entries.delete(key);
  }

  keys(): string[] {
    return [...this.#entries.keys()]; // least recently used first
  }

  stats(): CacheStats {
    return { hits: this.#hits, misses: this.#misses, evictions: this.#evictions };
  }
}
