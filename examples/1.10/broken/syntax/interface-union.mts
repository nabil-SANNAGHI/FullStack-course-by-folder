// file: examples/1.10/broken/syntax/interface-union.mts
// An interface names an object type only; a union needs a type alias.
interface Status = "draft" | "placed";
const status: Status = "draft";
console.log(status);
