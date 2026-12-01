// file: examples/1.2/broken/new-function.mts
function Line(this: { sku: string }, sku: string): void {
  this.sku = sku;
}

console.log(new Line("MUG")); // new: a fresh object becomes this

const BoundLine = Line.bind({ sku: "IGNORED" });
console.log(new BoundLine("CUP")); // new wins over bind
