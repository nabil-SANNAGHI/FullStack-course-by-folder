// file: examples/1.10/assertions.mts
// `as` changes what the compiler believes, never the value.
type Row = { sku: string; quantity: number };

const text: string = "12";
const lie = text as unknown as number; // the double assertion: always allowed
console.log(typeof lie, lie + 1);

// The Friday failure: the supplier sent the quantity as text.
const row = JSON.parse('{"sku":"pen","quantity":"12"}') as Row;
console.log(typeof row.quantity, row.quantity + 1);
