// file: examples/3.7/clinic/src/counter.shared.ts
type State = { count: number; copy: string };

const root = globalThis as typeof globalThis & { __clinicCounter?: State };
root.__clinicCounter ??= { count: 0, copy: crypto.randomUUID().slice(0, 4) };
const state: State = root.__clinicCounter;
console.log(`counter.shared loaded, state ${state.copy}`);

export function bump(): void {
  state.count += 1;
}

export function read(): { count: number; copy: string } {
  return { count: state.count, copy: state.copy };
}
