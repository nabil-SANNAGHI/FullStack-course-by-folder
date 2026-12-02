// file: acme-orders/src/domain/money.mts
// Money as integer minor units plus an ISO 4217 code (Section 1.4.5). BigInt keeps
// intermediate values exact; amountMinor stays a safe-integer number, the shape of
// web/src/domain/money.ts (Section 2.1.7). Bad input throws RangeError (Chapter 1.7).

export interface Money {
  readonly amountMinor: number; // integer minor units: cents for USD, yen for JPY
  readonly currency: string; // ISO 4217 code, for example "USD"
}

// A cache, not domain state: one formatter per locale and currency, built on first use.
// Map is a key-value collection (Chapter 1.5).
const formatters = new Map<string, Intl.NumberFormat>();
function formatterFor(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let format = formatters.get(key);
  if (format === undefined) {
    // throws RangeError for a malformed code such as "US"; nothing is cached then
    format = new Intl.NumberFormat(locale, { style: "currency", currency });
    formatters.set(key, format);
  }
  return format;
}

// Digits after the point (USD 2, JPY 0, BHD 3), from Intl's CLDR data. The lib types
// the option as possibly undefined; for currency style it is always set.
export function minorDigits(currency: string): number {
  return formatterFor("en-US", currency).resolvedOptions().maximumFractionDigits ?? 0;
}

// The one way to build Money: checks the code and that the amount is a safe integer.
export function money(amountMinor: number, currency: string): Money {
  minorDigits(currency); // RangeError: Invalid currency code : US
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${amountMinor}`);
  }
  return { amountMinor, currency };
}

// Decimal text to Money without floats: "19.99" USD gives 1999 (Section 1.4.5).
export function parseMoney(text: string, currency: string): Money {
  // optional minus, digits, optional point and fraction digits; no "1e3", no spaces
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (match === null) throw new RangeError(`not a decimal amount: "${text}"`);
  const [, sign = "", whole = "", fraction = ""] = match;
  const digits = minorDigits(currency);
  if (fraction.length > digits) {
    throw new RangeError(`${currency} allows ${digits} decimals: "${text}"`);
  }
  const minor = BigInt(whole + fraction.padEnd(digits, "0")); // exact at any size
  const amountMinor = Number(sign === "-" ? -minor : minor);
  if (!Number.isSafeInteger(amountMinor)) throw new RangeError(`too large: "${text}"`);
  return money(amountMinor, currency);
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new RangeError(`cannot add ${a.currency} and ${b.currency}`);
  }
  return money(a.amountMinor + b.amountMinor, a.currency); // checks the safe range
}

// numerator / denominator rounded half to even: an exact tie goes to the even
// neighbour. Same signature and results as web/ (Section 2.3.6).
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

// amount x rate, rounded once, half to even: 10% (1000 bps) of 1999 is 199.9 -> 200.
export function percentOf(amount: Money, rateBps: number): Money {
  if (!Number.isSafeInteger(rateBps) || rateBps < 0) {
    throw new RangeError(`rate must be a non-negative integer, got ${rateBps}`);
  }
  const scaled = amount.amountMinor * rateBps; // not a safe integer: roundHalfEven throws
  return money(roundHalfEven(scaled, BASIS_POINTS_PER_UNIT), amount.currency);
}

// Rounding policy for tax: percentOf's, so taxOf(1000 cents, 825) is 82 as in web/.
export function taxOf(amount: Money, rateBps: number): Money {
  return percentOf(amount, rateBps);
}

// Splits amount in proportion to weights; the shares add up to amount exactly
// (largest-remainder allocation, Section 1.4.5). Negative amounts are mirrored.
export function allocate(amount: Money, weights: readonly number[]): Money[] {
  const { amountMinor: total, currency } = money(amount.amountMinor, amount.currency);
  if (total < 0) {
    return allocate(money(-total, currency), weights).map((share) =>
      money(0 - share.amountMinor, currency), // 0 - x, not -x: no -0 for a zero share
    );
  }
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (!weights.every((w) => Number.isSafeInteger(w) && w >= 0) || sum <= 0) {
    throw new RangeError(`bad weights: ${weights.join(", ")}`);
  }
  const t = BigInt(total);
  const s = BigInt(sum);
  const shares = weights.map((weight) => Number((t * BigInt(weight)) / s)); // floor
  const rests = weights.map((weight) => (t * BigInt(weight)) % s);
  let left = total - shares.reduce((acc, share) => acc + share, 0); // units to give
  while (left > 0) {
    let best = 0; // index of the largest remainder; a tie keeps the earlier share
    for (let i = 1; i < rests.length; i++) {
      if ((rests[i] ?? 0n) > (rests[best] ?? 0n)) best = i;
    }
    shares[best] = (shares[best] ?? 0) + 1;
    rests[best] = -1n; // one extra unit per share at most
    left -= 1;
  }
  return shares.map((share) => money(share, currency));
}

// Formats exactly, with no float and no type assertion: the whole units are formatted
// as a BigInt, then the fraction part's digits are replaced by the exact minor digits.
export function formatMoney(amount: Money, locale: string): string {
  const { amountMinor, currency } = money(amount.amountMinor, amount.currency);
  const format = formatterFor(locale, currency);
  const digits = format.resolvedOptions().maximumFractionDigits ?? 0;
  const size = BigInt(Math.abs(amountMinor));
  const scale = 10n ** BigInt(digits);
  const whole = size / scale;
  const rest = size % scale; // the minor digits: 5 for 0.05
  // -0 keeps the minus sign for amounts between -1 and 0 units: "-$0.05"
  const wholeValue = amountMinor >= 0 ? whole : whole === 0n ? -0 : -whole;
  // rest as a number below 1 (0.05) formats to the locale's own digits ("05");
  // find returns the first part that passes the test, or undefined
  const fraction = format
    .formatToParts(Number(rest) / 10 ** digits)
    .find((part) => part.type === "fraction");
  return format
    .formatToParts(wholeValue) // pieces: currency, integer, group, decimal, fraction
    .map((part) => (part.type === "fraction" ? (fraction?.value ?? "") : part.value))
    .join("");
}
