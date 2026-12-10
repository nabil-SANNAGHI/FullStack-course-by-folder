// file: examples/1.10/broken/overload-impl-call.mts
// The implementation accepts a union, but callers only see the overload signatures.
function size(text: string): number;
function size(items: readonly string[]): number;
function size(input: string | readonly string[]): number {
  return input.length;
}

function sizeOf(value: string | readonly string[]): number {
  return size(value); // the implementation could serve this call; the overloads do not
}
console.log(sizeOf("abc"));
