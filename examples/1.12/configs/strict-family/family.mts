// file: examples/1.12/configs/strict-family/family.mts
// Section 1.12.2: one error per strict flag (tsc -p examples/1.12/configs/strict-family).
type Handler = (value: string | number) => void;
type Line = { sku: string };

const names = new Map<string, string>();
const label: string = names.get("MUG"); // strictNullChecks: TS2322

function double(value) { // noImplicitAny: TS7006
  return value * 2;
}

// strictFunctionTypes: TS2322
const onText: Handler = (value: string) => console.log(value.length);

function add(a: number, b: number): number {
  return a + b;
}
const addOne = add.bind(null, "1"); // strictBindCallApply: TS2345

class Cart {
  lines: Line[]; // strictPropertyInitialization: TS2564
}

function total(): number {
  return this.lines.length; // noImplicitThis: TS2683
}

try {
  JSON.parse("{");
} catch (error) {
  console.log(error.message); // useUnknownInCatchVariables: TS18046
}

const iterator = [1, 2][Symbol.iterator]();
const step = iterator.next();
if (step.done) {
  const last: number = step.value; // strictBuiltinIteratorReturn: TS2322
  console.log(last);
}

console.log(label, double, onText, addOne, Cart, total);
