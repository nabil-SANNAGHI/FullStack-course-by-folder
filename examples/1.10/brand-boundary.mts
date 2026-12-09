// file: examples/1.10/brand-boundary.mts
type OrderId = string & { readonly __brand: "OrderId" };
type CurrencyCode = string & { readonly __brand: "CurrencyCode" };
type RawRow = { order: string; currency: string; totalMinor: number };
type Row = { order: OrderId; currency: CurrencyCode; totalMinor: number };

function parseRow(raw: RawRow): Row {
  if (raw.order.trim() === "") throw new Error("blank order id");
  if (!/^[A-Z]{3}$/.test(raw.currency)) throw new Error(`bad currency: ${raw.currency}`);
  return {
    order: raw.order as OrderId,
    currency: raw.currency as CurrencyCode,
    totalMinor: raw.totalMinor,
  };
}

// From here on, only branded values are accepted.
function describe(row: Row): string {
  return `${row.order} ${row.totalMinor} ${row.currency}`;
}

for (const raw of [
  { order: "o-1", currency: "USD", totalMinor: 4000 },
  { order: "o-2", currency: "usd", totalMinor: 900 },
]) {
  try {
    console.log(describe(parseRow(raw)));
  } catch (error) {
    console.log(error instanceof Error ? error.message : error);
  }
}
