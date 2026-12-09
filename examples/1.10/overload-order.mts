// file: examples/1.10/overload-order.mts
function reveal(_value: unknown): void {}

// The compiler tries overloads top to bottom and takes the first that fits.
function kind(value: string | number): "any";
function kind(value: string): "text";
function kind(value: string | number): string {
  return typeof value;
}

function kindFixed(value: string): "text";
function kindFixed(value: string | number): "any";
function kindFixed(value: string | number): string {
  return typeof value === "string" ? "text" : "any";
}

reveal(kind("a"));
reveal(kindFixed("a"));
reveal(kindFixed(1));
console.log(kind("a"), kindFixed("a"), kindFixed(1));
