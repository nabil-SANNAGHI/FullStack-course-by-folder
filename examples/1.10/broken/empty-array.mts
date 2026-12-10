// file: examples/1.10/broken/empty-array.mts
const found = []; // nothing to infer from: TS7034 here, TS7005 at each use (any[])
console.log(found);
