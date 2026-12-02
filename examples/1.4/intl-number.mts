// file: examples/1.4/intl-number.mts
// replaceAll swaps every no-break space (U+00A0) for "~" so it shows in print
const show = (text: string): string => text.replaceAll("\u00a0", "~");
const money = (locale: string, currency: string): Intl.NumberFormat =>
  new Intl.NumberFormat(locale, { style: "currency", currency });

console.log(money("en-US", "USD").format(1234.5), money("en-US", "JPY").format(1234.5));
console.log(show(money("de-DE", "EUR").format(1234567.89)));
console.log(money("en-IN", "EUR").format(1234567.89)); // Indian digit grouping
const accounting = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  currencySign: "accounting", // negatives in parentheses
});
console.log(money("en-US", "USD").format(-5), accounting.format(-5));
// formatToParts returns the pieces of the text, each with a type
const parts = money("de-DE", "EUR").formatToParts(-1234.5);
console.log(parts.map((part) => part.type).join(" "));
try {
  money("en-US", "US");
} catch (error) {
  console.log(String(error));
}
