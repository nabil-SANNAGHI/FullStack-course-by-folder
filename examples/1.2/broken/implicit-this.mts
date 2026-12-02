// file: examples/1.2/broken/implicit-this.mts
function show() {
  return this; // which this? no annotation says
}

console.log(show());
