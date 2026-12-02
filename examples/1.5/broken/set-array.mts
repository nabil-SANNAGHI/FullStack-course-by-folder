// file: examples/1.5/broken/set-array.mts
const catalog = new Set(["MUG", "PEN"]);
console.log(catalog.difference(["PEN"])); // an array, not a set-like object
