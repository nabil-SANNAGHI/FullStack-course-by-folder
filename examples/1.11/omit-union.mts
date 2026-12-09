// file: examples/1.11/omit-union.mts
// revealType() does nothing at run time; tools/reveal.mts prints the type it is given.
function revealType<T>(): void {}
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type Shape =
  | { id: string; kind: "box"; width: number }
  | { id: string; kind: "dot" };

// Omit works on keyof Shape, which is only the keys every member has.
type Collapsed = Omit<Shape, "id">;
// Distributive (Section 1.11.5): Omit runs on each member, and the results are joined.
type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Kept = DistOmit<Shape, "id">;

revealType<Collapsed>();

const collapsed: Equal<Collapsed, { kind: "box" | "dot" }> = true;
const kept: Equal<Kept, { kind: "box"; width: number } | { kind: "dot" }> = true;

// Readonly is shallow, like Object.freeze (Section 1.3.6): only the top level is locked.
type Cart = { lines: { sku: string }[] };
const cart: Readonly<Cart> = { lines: [{ sku: "MUG" }] };
cart.lines[0] = { sku: "TEE" };
const lines: Cart["lines"] = cart.lines;

console.log(collapsed, kept, lines);
