// file: acme-orders/web/src/domain/money.ts
export type Money = {
  readonly amountMinor: number; // integer minor units: cents for USD, yen for JPY
  readonly currency: string; // ISO 4217 code, for example "USD"
};

// One formatter per locale and currency, built on first use and then reused, so a
// table of rows in one currency builds one formatter, not one per row per render.
const formatters = new Map<string, Intl.NumberFormat>();
function formatterFor(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let format = formatters.get(key);
  if (format === undefined) {
    format = new Intl.NumberFormat(locale, { style: "currency", currency });
    formatters.set(key, format); // a constructor that throws caches nothing
  }
  return format;
}

// Formats without floating-point math: the integer becomes an exact decimal string.
export function formatMoney(money: Money, locale: string): string {
  const { amountMinor, currency } = money;
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${amountMinor}`);
  }
  const format = formatterFor(locale, currency);
  const scale = format.resolvedOptions().maximumFractionDigits; // 2 for USD, 0 for JPY
  if (scale === undefined) {
    throw new RangeError(`no minor-unit digits known for ${currency}`);
  }
  const digits = String(Math.abs(amountMinor)).padStart(scale + 1, "0");
  const point = digits.length - scale;
  const sign = amountMinor < 0 ? "-" : "";
  const decimal = `${sign}${digits.slice(0, point)}.${digits.slice(point) || "0"}`;
  return format.format(decimal as Intl.StringNumericLiteral);
}

// Divides two integers and rounds the quotient to an integer, half to even: an exact
// tie (x.5) goes to the even neighbour, so ties do not all drift the same way.
// BigInt division is exact; a Number division could round before we do.
export function roundHalfEven(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError(`not safe integers: ${numerator} / ${denominator}`);
  }
  if (denominator <= 0) {
    throw new RangeError(`denominator must be positive, got ${denominator}`);
  }
  const n = BigInt(numerator);
  const d = BigInt(denominator);
  const quotient = n / d; // truncates toward zero
  const twiceRest = 2n * (n % d < 0n ? -(n % d) : n % d);
  const odd = quotient % 2n !== 0n;
  const away = twiceRest > d || (twiceRest === d && odd);
  return Number(away ? quotient + (n < 0n ? -1n : 1n) : quotient);
}

// A basis point is 1/100 of a percent: 825 basis points is a rate of 8.25%.
export const BASIS_POINTS_PER_UNIT = 10_000;

// Rounding policy: tax is rounded once, half to even, in integer minor units.
export function taxOf(amount: Money, rateBps: number): Money {
  if (!Number.isSafeInteger(rateBps) || rateBps < 0) {
    throw new RangeError(`rate must be a non-negative integer, got ${rateBps}`);
  }
  const scaled = amount.amountMinor * rateBps; // not a safe integer: roundHalfEven throws
  return {
    amountMinor: roundHalfEven(scaled, BASIS_POINTS_PER_UNIT),
    currency: amount.currency,
  };
}
