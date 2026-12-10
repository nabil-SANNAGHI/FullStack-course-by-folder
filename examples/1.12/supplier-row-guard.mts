// file: examples/1.12/supplier-row-guard.mts
// The supplier row of examples/1.10/supplier-row.mts, checked by a type guard.
type SupplierRow = { sku: string; quantity: number };
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }; // Section 1.11.9

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSupplierRow(value: unknown): value is SupplierRow {
  return (
    isRecord(value) &&
    typeof value["sku"] === "string" &&
    typeof value["quantity"] === "number"
  );
}

// Parse, don't validate: the caller gets a new SupplierRow or a reason, never raw JSON.
function parseRow(text: string): Result<SupplierRow, string> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "not JSON" };
  }
  if (!isSupplierRow(raw)) return { ok: false, error: "not a supplier row" };
  return { ok: true, value: { sku: raw.sku, quantity: raw.quantity } };
}

const texts = ['{"sku":"pen","quantity":12}', '{"sku":"pen","quantity":"12"}', "7", "{"];
for (const text of texts) {
  console.log(JSON.stringify(parseRow(text)));
}
