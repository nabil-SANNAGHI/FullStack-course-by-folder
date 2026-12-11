// One copy of each piece of in-memory state per process, found by name on globalThis.
// A route and a page got separate copies of a plain module (Section 3.7.8; cause not
// investigated), so a module-level Map would be copied too. A database replaces this
// in Part 06.
export function shared<T>(name: string, make: () => T): T {
  const root = globalThis as unknown as Record<string, unknown>;
  const key = `__acme_${name}`;
  root[key] ??= make();
  return root[key] as T;
}
