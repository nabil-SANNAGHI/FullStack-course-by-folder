// file: examples/2.7/promise-cache.ts
// Chapter 2.7's teaching cache for `use(promise)`: one promise per key, so every render
// that asks for the same key gets the same promise instance. Not a production cache:
// no expiry, no invalidation, and a rejected promise stays cached.
const promises = new Map<string, Promise<unknown>>();

export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let promise = promises.get(key) as Promise<T> | undefined;
  if (promise === undefined) {
    promise = load(); // called once per key; later calls reuse the stored promise
    promises.set(key, promise);
  }
  return promise;
}

export function clearCache(): void {
  promises.clear();
}
