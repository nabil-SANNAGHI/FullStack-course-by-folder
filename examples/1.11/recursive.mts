// file: examples/1.11/recursive.mts
// revealType() does nothing at run time; tools/reveal.mts prints the type it is given.
function revealType<T>(): void {}

// A type that names itself: arrays and objects hold more Json.
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
// Recursion in a mapped type: lock every level.
type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> };
// Dotted paths: each key, and each key followed by the paths inside its value.
type Paths<T> = T extends object
  ? { [K in keyof T & string]: K | `${K}.${Paths<T[K]>}` }[keyof T & string]
  : never;
// Tail-recursive: the recursive call is the whole result, and the length of the
// accumulator A counts the steps.
type Count<N extends number, A extends unknown[] = []> = A["length"] extends N
  ? A["length"]
  : Count<N, [...A, unknown]>;

type Cart = { lines: { n: number }[] };
type Tree = { a: { b: number; c: { d: string } }; e: boolean };

revealType<DeepReadonly<Cart>>();
revealType<Paths<Tree>>();
revealType<Count<999>>();

const order: Json = { id: "A-1", lines: [{ sku: "MUG", quantity: 2 }], note: null };
const frozen: DeepReadonly<Tree> = { a: { b: 1, c: { d: "x" } }, e: true };
console.log(JSON.stringify(order), frozen.a.c.d);
