// file: examples/1.10/broken/erased-types.mts
const total: number = "12"; // the annotation says number; the value is a string
console.log(total, typeof total);
