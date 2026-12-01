// file: examples/1.2/broken/sort-readonly.mts
interface Line {
  readonly sku: string;
}

const bySku = (a: Line, b: Line): number => (a.sku < b.sku ? -1 : 1);

function firstSku(lines: readonly Line[]): string | undefined {
  return lines.sort(bySku)[0]?.sku; // bug: sort would change the caller's array
}

console.log(firstSku([{ sku: "B" }, { sku: "A" }]));
