// file: examples/3.7/clinic/src/counter.plain.ts
const copy = crypto.randomUUID().slice(0, 4);
console.log(`counter.plain loaded, copy ${copy}`);
let count = 0;

export function bump(): void {
  count += 1;
}

export function read(): { count: number; copy: string } {
  return { count, copy };
}
