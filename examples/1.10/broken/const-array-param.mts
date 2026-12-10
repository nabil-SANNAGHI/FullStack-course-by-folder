// file: examples/1.10/broken/const-array-param.mts
const skus = ["MUG", "PEN"] as const;

function countSkus(list: string[]): number {
  return list.length;
}

console.log(countSkus(skus));
