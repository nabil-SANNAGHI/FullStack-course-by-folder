// file: examples/2.3/broken/readonly-mutation.tsx
type CartLine = Readonly<{ sku: string; qty: number }>;
type CartState = Readonly<{ lines: readonly CartLine[] }>;

export function addLine(state: CartState, line: CartLine): CartState {
  state.lines.push(line);
  for (const l of state.lines) l.qty += 1;
  return state;
}

export function fixedAddLine(state: CartState, line: CartLine): CartState {
  return { lines: [...state.lines, line] };
}
