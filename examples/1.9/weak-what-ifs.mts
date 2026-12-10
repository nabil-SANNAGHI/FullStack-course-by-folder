// file: examples/1.9/weak-what-ifs.mts
import { collect } from "./gc-helper.mts";

const totals = new WeakMap<object, number>();

// What if the key is a string, or a registered symbol (Symbol.for)? TypeScript rejects
// both (TS2345), so Reflect.apply (Section 1.3.7; like f.apply, Section 1.2.3) calls
// set() without that check.
for (const key of ["A-1", Symbol.for("A-1")]) {
  try {
    Reflect.apply(totals.set, totals, [key, 1_250]);
  } catch (error) {
    console.log(String(error));
  }
}

// What if the key is a symbol made by Symbol()? It is unique, so it can be held weakly.
const byTag = new WeakMap<symbol, number>();
const unique = Symbol("A-1");
byTag.set(unique, 1_250);
console.log("non-registered symbol key:", byTag.get(unique));

// What if the value refers back to its key?
interface Row {
  readonly id: string;
}
const notes = new WeakMap<Row, { readonly row: Row }>();
function addNote(): WeakRef<Row> {
  const row: Row = { id: "A-2" };
  notes.set(row, { row }); // the value holds the key strongly
  return new WeakRef(row);
}
const probe = addNote();
await collect();
console.log("key collected despite its value:", probe.deref() === undefined);
