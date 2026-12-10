// file: examples/1.12/lying-guard.mts
// A guard that checks one field and promises two: the compiler believes the promise.
type Line = { sku: string; quantity: number };

function isLineLoose(value: unknown): value is Line {
  return typeof value === "object" && value !== null && "sku" in value;
}

for (const text of ['{"sku":"MUG"}', '{"sku":"MUG","quantity":"12"}']) {
  const input: unknown = JSON.parse(text);
  if (isLineLoose(input)) {
    const doubled: number = input.quantity * 2;
    const next: number = input.quantity + 1;
    console.log(text, "->", doubled, next);
  }
}
