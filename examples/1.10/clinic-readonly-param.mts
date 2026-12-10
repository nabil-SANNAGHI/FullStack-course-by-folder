// file: examples/1.10/clinic-readonly-param.mts
const skus = ["MUG", "PEN"] as const;

function countSkus(list: readonly string[]): number {
  return list.length;
}

console.log(countSkus(skus));
