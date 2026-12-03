// file: examples/1.8/tax-table.mts
// VAT rates in basis points (Section 1.4.5) come from JSON files, not code.
// The attribute tells the host to load the file as JSON and never run it.
import rates from "./tax-rates.json" with { type: "json" };

// Copied from examples/1.4/money-round.mts (examples never import other chapters).
function roundHalfEven(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError(`not safe integers: ${numerator} / ${denominator}`);
  }
  if (denominator <= 0) throw new RangeError(`bad denominator: ${denominator}`);
  const n = BigInt(numerator);
  const d = BigInt(denominator);
  const quotient = n / d; // truncates toward zero
  const twiceRest = 2n * (n % d < 0n ? -(n % d) : n % d); // twice the remainder's size
  const odd = quotient % 2n !== 0n;
  const away = twiceRest > d || (twiceRest === d && odd); // past half, or a tie on odd
  return Number(away ? quotient + (n < 0n ? -1n : 1n) : quotient);
}

// Allowlist: tenant name -> loader. Specifiers are literals, never built from input.
// import()'s second argument carries the attributes under the key `with`.
const overrideLoaders = new Map([
  [
    "acme-books",
    () => import("./tax-overrides/acme-books.json", { with: { type: "json" } }),
  ],
]);

async function eurRateFor(tenant: string | undefined): Promise<number> {
  const load = tenant === undefined ? undefined : overrideLoaders.get(tenant);
  if (load === undefined) return rates.EUR; // tsc typed rates from the file's content
  const override = await load(); // the namespace object: the JSON is its default
  return override.default.EUR;
}

for (const tenant of [undefined, "acme-books"]) {
  const rateBps = await eurRateFor(tenant);
  const taxes = [1999, 2500].map((cents) => roundHalfEven(cents * rateBps, 10_000));
  console.log(`${tenant ?? "default"}: ${rateBps} bps, tax ${taxes.join(" and ")} cents`);
}
