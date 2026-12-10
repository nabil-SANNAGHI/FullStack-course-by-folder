// file: examples/1.12/broken/cheat-errors.mts
// Three errors from the cheat sheet. Check: npx tsc -p examples/1.12/broken
const sizes: number[] = [10, 20];
const first: number = sizes[0]; // noUncheckedIndexedAccess: may be undefined

const raw: unknown = JSON.parse('{"quantity":3}');
const row: { quantity: number } = raw; // unknown is not assignable: parse it first

enum Status { // erasable syntax only: enum needs emit, so `node` cannot strip it
  Draft,
}
console.log(first, row, Status.Draft);
