// Built-in narrowing: reveal prints the type the compiler holds at each point.
function reveal(_value: unknown): void {}

function describe(x: string | number | undefined): string {
  reveal(x); // before any check: all three members
  if (x === undefined) return "missing"; // early return: undefined is gone below
  reveal(x);
  if (typeof x === "string") {
    reveal(x);
    return x.toUpperCase();
  }
  reveal(x);
  return x.toFixed(1);
}

function inspect(u: unknown, when: Date | string): string {
  if (typeof u === "object" && u !== null && "id" in u) {
    reveal(u); // `in` keeps the id property in view
  }
  if (Array.isArray(u)) reveal(u); // a list of unknown things
  if (when instanceof Date) reveal(when);
  else reveal(when); // the other member
  return typeof u;
}

console.log(describe(undefined), describe("pen"), describe(2.5));
console.log(inspect({ id: 1 }, new Date(0)), inspect([1], "now"));
