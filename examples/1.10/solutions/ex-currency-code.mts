// file: examples/1.10/solutions/ex-currency-code.mts
export type CurrencyCode = string & { readonly __brand: "CurrencyCode" };
export type Price = { readonly minor: number; readonly currency: CurrencyCode };

export function currencyCode(raw: string): CurrencyCode {
  if (!/^[A-Z]{3}$/.test(raw)) {
    throw new RangeError(`not a currency code: ${JSON.stringify(raw)}`);
  }
  return raw as CurrencyCode;
}

export function addPrice(left: Price, right: Price): Price {
  if (left.currency !== right.currency) {
    throw new RangeError(`cannot add ${left.currency} to ${right.currency}`);
  }
  return { minor: left.minor + right.minor, currency: left.currency };
}
