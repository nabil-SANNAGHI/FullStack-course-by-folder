// file: examples/1.12/unchecked-index.mts
// Section 1.12.2: noUncheckedIndexedAccess (set in acme-orders/tsconfig.json) adds
// undefined to a read through an index or an index signature.
function reveal(_value: unknown): void {}

type Status = "draft" | "placed";
const labels: Record<Status, string> = { draft: "Draft", placed: "Placed" };
const prices: Record<string, number> = { MUG: 1200 };
const skus: string[] = ["MUG", "PEN"];

function first(status: Status): string {
  return labels[status];
}

reveal(skus[0]);
reveal(prices["MUG"]);
reveal(labels.draft);

const price = prices["PEN"];
console.log(price === undefined ? "no price" : price + 1, first("draft"));
