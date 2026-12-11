// file: examples/3.6/invalidate-app/app/store.ts
// A stand-in for a database: one price, and a count of how often the cached read ran.
export const db = { price: 100, cachedReads: 0 };
