// file: examples/1.1/solutions/ex-scope-sim.mts
export interface Slot {
  readonly initialized: boolean; // false: the declaration has not run yet (the TDZ)
  readonly value: number | string | undefined;
}

export type Scope = Map<string, Slot>;

// Resolves `name` like the scope chain: innermost scope first, the first match wins.
export function resolve(
  name: string,
  chain: readonly Scope[],
): number | string | undefined {
  for (const scope of chain) {
    const slot = scope.get(name);
    if (slot === undefined) {
      continue; // not declared in this scope: try the next one out
    }
    if (!slot.initialized) {
      // Declared here, so the search stops here, even if an outer scope has the name.
      throw new ReferenceError(`Cannot access '${name}' before initialization`);
    }
    return slot.value;
  }
  throw new ReferenceError(`${name} is not defined`);
}
