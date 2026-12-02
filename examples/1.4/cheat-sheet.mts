// file: examples/1.4/cheat-sheet.mts
// Chapter 1.4 on one page. Run: node examples/1.4/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

// 1. Seven primitive types; typeof null is "object" (a historical bug), so test
//    null with === null. A symbol key is unique and JSON.stringify skips it.
const orderId = Symbol("orderId");
const tagged = { id: "A-1", [orderId]: 7 };
console.log("typeof:", typeof null, typeof 10n, typeof orderId, JSON.stringify(tagged));

// 2. Use === by default. x == null is the one loose idiom (null or undefined).
//    Object.is tells NaN and -0 apart; includes uses SameValueZero (NaN found).
const missing: string | null | undefined = undefined;
const bad = Number("x"); // NaN, the one value not === to itself
console.log("equality:", bad === bad, Object.is(bad, NaN), Object.is(-0, 0));
console.log("loose idiom:", missing == null, [NaN].includes(NaN), [NaN].indexOf(NaN));

// 3. Convert explicitly at boundaries: + joins a string, Number() converts and
//    gives NaN for bad input, so check the result.
const qty = "2"; // a query-string value is always text
console.log("convert:", qty + 1, Number(qty) + 1, Number("2x"), Number(""));

// 4. A double is exact for safe integers only. Use BigInt for big ids and for
//    exact products; never mix BigInt and number without converting.
console.log("doubles:", 0.1 + 0.2, Number.MAX_SAFE_INTEGER + 2);
console.log("safe:", Number.isSafeInteger(2 ** 53), BigInt("9007199254740993") + 2n);

// 5. Money: integer minor units plus a currency code, a named rounding policy
//    (half-even here), and largest-remainder splits that add up exactly.
//    Copied from Section 1.4.5 without input checks; allocate uses number math,
//    exact while total * weight stays a safe integer (1.4.5's version uses BigInt).
function roundHalfEven(numerator: number, denominator: number): number {
  const n = BigInt(numerator);
  const d = BigInt(denominator);
  const quotient = n / d; // truncates toward zero
  const twiceRest = 2n * (n % d < 0n ? -(n % d) : n % d);
  const away = twiceRest > d || (twiceRest === d && quotient % 2n !== 0n);
  return Number(away ? quotient + (n < 0n ? -1n : 1n) : quotient);
}
function allocate(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  const shares = weights.map((weight) => Math.floor((total * weight) / sum));
  const rests = weights.map((weight) => (total * weight) % sum);
  let left = total - shares.reduce((acc, share) => acc + share, 0);
  while (left > 0) {
    let best = 0; // the largest remainder gets the next cent; a tie keeps the first
    for (let i = 1; i < rests.length; i++) {
      if ((rests[i] ?? 0) > (rests[best] ?? 0)) best = i;
    }
    shares[best] = (shares[best] ?? 0) + 1;
    rests[best] = -1;
    left -= 1;
  }
  return shares;
}
const discount = roundHalfEven(1005 * 1000, 10_000); // 10% of $10.05 is 100.5 cents
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
console.log("money:", discount, allocate(discount, [336, 336, 333]), usd.format(9.5));

// 6. length counts UTF-16 code units; Intl.Segmenter counts graphemes (what a
//    reader sees). Normalize to NFC before comparing or counting.
const gift = "Zo\u00EB \u{1F381}"; // U+00EB e with diaeresis, U+1F381 gift
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
let graphemeCount = 0;
// segment() returns an iterable, a value for...of can loop over (Chapter 1.5)
// _ names a value we do not use
for (const _ of segmenter.segment(gift)) graphemeCount += 1;
const composed: string = "Zo\u00EB"; // typed string, so tsc allows the compare
const decomposed = "Zoe\u0308"; // e plus U+0308 combining diaeresis
console.log("strings:", gift.length, graphemeCount, decomposed === composed);
console.log("normalize:", decomposed.normalize("NFC") === composed);

// 7. Store instants in UTC, calendar values as plain dates and times, and zone ids
//    (America/New_York), not offsets. Add { days: 1 }, not { hours: 24 }, across DST.
const placed = Temporal.Instant.from("2026-12-24T05:00:00Z");
console.log("instant:", placed.toZonedDateTimeISO("Asia/Tokyo").toString());
const dueDate = Temporal.PlainDate.from("2026-01-31").add({ months: 1 }); // clamps
console.log("plain date:", dueDate.toString());
const noon = Temporal.ZonedDateTime.from("2026-03-07T12:00[America/New_York]");
console.log("days:", noon.add({ days: 1 }).toString());
console.log("hours:", noon.add({ hours: 24 }).toString());
