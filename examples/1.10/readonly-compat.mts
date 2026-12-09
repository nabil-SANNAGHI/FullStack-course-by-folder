// file: examples/1.10/readonly-compat.mts
type ReadOnlyRow = { readonly id: string };
type MutableRow = { id: string };

const original: ReadOnlyRow = { id: "A-1" };
const alias: MutableRow = original; // compiles: readonly is not part of compatibility
alias.id = "A-2"; // changes the value that `original` also sees
console.log(original.id);
