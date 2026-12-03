// file: examples/1.8/cheat-sheet-lib.mts
// The cheat sheet's helper module. It prints nothing and has no top-level await, so
// both import and require() can load it.
export let count = 0; // a named export: importers read it, only this module assigns it

export function increment(): void {
  count += 1;
}

// Integer cents to "12.50" (rounding stays with the caller, Section 1.4.5).
export function formatCents(cents: number): string {
  return `${Math.trunc(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
