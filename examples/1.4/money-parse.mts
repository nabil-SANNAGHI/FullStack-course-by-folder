// file: examples/1.4/money-parse.mts
// Digits after the point for a currency, as Intl reports them (CLDR, Unicode's
// locale data).
export function minorDigits(currency: string): number {
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits; // settings it chose
  if (digits === undefined) throw new RangeError(`no digits known for ${currency}`);
  return digits;
}

// Decimal text to integer minor units, without floats: "19.99" USD gives 1999.
export function parseMinor(text: string, currency: string): number {
  // ^ start, (-?) an optional minus, (\d+) digits, (?:\.(\d+))? an optional point
  // and fraction digits, $ end; exec returns the matched groups, or null
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (match === null) throw new RangeError(`not a decimal amount: "${text}"`);
  const [, sign = "", whole = "", fraction = ""] = match; // skip [0]; "" if unmatched
  const digits = minorDigits(currency);
  if (fraction.length > digits) {
    throw new RangeError(`${currency} allows ${digits} decimals: "${text}"`);
  }
  // padEnd adds "0"s up to the length: "5" becomes "50" for 2 digits
  const minor = BigInt(whole + fraction.padEnd(digits, "0")); // exact at any size
  const result = Number(sign === "-" ? -minor : minor);
  if (!Number.isSafeInteger(result)) throw new RangeError(`too large: "${text}"`);
  return result;
}
