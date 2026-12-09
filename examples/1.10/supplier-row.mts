// file: examples/1.10/supplier-row.mts
type Row = { sku: string; quantity: number };
type Checked = { ok: true; row: Row } | { ok: false; reason: string };

function checkRow(input: unknown): Checked {
  if (typeof input !== "object" || input === null) {
    return { ok: false, reason: "not an object" };
  }
  if (!("sku" in input) || typeof input.sku !== "string") {
    return { ok: false, reason: "sku must be a string" };
  }
  if (!("quantity" in input) || typeof input.quantity !== "number") {
    return { ok: false, reason: "quantity must be a number" };
  }
  return { ok: true, row: { sku: input.sku, quantity: input.quantity } };
}

const texts = ['{"sku":"pen","quantity":12}', '{"sku":"pen","quantity":"12"}', "7"];
for (const text of texts) {
  console.log(JSON.stringify(checkRow(JSON.parse(text))));
}
