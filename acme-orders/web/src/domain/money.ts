// file: acme-orders/web/src/domain/money.ts
export type Money = {
  readonly amountMinor: number; // integer minor units: cents for USD, yen for JPY
  readonly currency: string; // ISO 4217 code, for example "USD"
};

// Formats without floating-point math: the integer becomes an exact decimal string.
export function formatMoney(money: Money, locale: string): string {
  const { amountMinor, currency } = money;
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${amountMinor}`);
  }
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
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
