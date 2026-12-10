// file: examples/1.10/broken/overload-no-impl.mts
function label(value: string): string;
function label(value: number): string;
function label(value: string): string {
  return value;
}

console.log(label("a"));
