// One copy of each piece of in-memory state per process, found by name on globalThis.
// Route Handlers, pages and Actions are bundled apart, so a plain module-level Map
// would exist once per bundle (Section 3.7.8). A database replaces this in Part 06.
export function shared<T>(name: string, make: () => T): T {
  const root = globalThis as unknown as Record<string, unknown>;
  const key = `__acme_${name}`;
  root[key] ??= make();
  return root[key] as T;
}
