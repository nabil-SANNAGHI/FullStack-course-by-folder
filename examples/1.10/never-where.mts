// Where never appears: an empty array literal, and a function that always throws.
function reveal(_value: unknown): void {}

function fail(message: string): never {
  throw new Error(message); // never returns normally
}

reveal([]); // no elements, so the element type has no values
reveal(fail); // the function's own type
console.log(typeof fail);
