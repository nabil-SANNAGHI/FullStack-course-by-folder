// file: examples/1.11/equal.mts
// Equal<A, B> is true only when each type is assignable to the other; brackets keep
// the union intact (no distribution).
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type Status = "draft" | "placed" | "shipped";
type Open = Exclude<Status, "shipped">;

// A type test: each line compiles only while its claim holds (Section 1.10.8).
const same: Equal<Open, "draft" | "placed"> = true;
const differs: Equal<Open, Status> = false;

// An overloaded function: ReturnType reads its last signature.
function find(id: string): string;
function find(id: number): number;
function find(id: string | number): string | number {
  return id;
}
type Found = ReturnType<typeof find>;
const found: Equal<Found, number> = true;

console.log("type tests compile:", same, differs, found);
