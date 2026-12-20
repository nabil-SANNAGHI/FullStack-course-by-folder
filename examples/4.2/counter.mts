// file: examples/4.2/counter.mts (a module with state: one counter)
let count = 0;
export function bump(): number {
  count += 1;
  return count;
}
