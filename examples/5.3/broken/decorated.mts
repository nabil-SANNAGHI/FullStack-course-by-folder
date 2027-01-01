// file: examples/5.3/broken/decorated.mts
function marked(target: object): void {
  console.log(typeof target);
}

@marked
class Invoice {}
