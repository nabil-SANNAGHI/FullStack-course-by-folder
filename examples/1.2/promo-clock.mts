// file: examples/1.2/promo-clock.mts
interface Promotion {
  readonly code: string;
  readonly startsAtMs: number; // inclusive; milliseconds since 1970-01-01 UTC
  readonly endsAtMs: number; // exclusive
}

const weekend: Promotion = {
  code: "WEEKEND10",
  startsAtMs: 1795737600000, // 2026-11-27T00:00:00Z
  endsAtMs: 1795996800000, // 2026-11-30T00:00:00Z
};

// Impure: Date.now() returns the current time in milliseconds since 1970-01-01 UTC.
function isPromoActiveToday(promo: Promotion): boolean {
  const nowMs = Date.now(); // hidden input: the answer depends on the day
  return nowMs >= promo.startsAtMs && nowMs < promo.endsAtMs;
}

// Pure: the caller passes the time in.
function isPromoActive(promo: Promotion, nowMs: number): boolean {
  return nowMs >= promo.startsAtMs && nowMs < promo.endsAtMs;
}

interface ClockDeps {
  readonly now: () => number;
}

// The edge: the only function that is handed a clock.
function createPromoChecker(deps: ClockDeps): (promo: Promotion) => boolean {
  return (promo) => isPromoActive(promo, deps.now());
}

console.log("today:", isPromoActiveToday(weekend)); // varies with the clock
console.log("before:", isPromoActive(weekend, 1795694400000)); // 2026-11-26 12:00
console.log("during:", isPromoActive(weekend, 1795867200000)); // 2026-11-28 12:00
console.log("after:", isPromoActive(weekend, 1796126400000)); // 2026-12-01 12:00

const realChecker = createPromoChecker({ now: () => Date.now() }); // production
const fixedChecker = createPromoChecker({ now: () => 1795867200000 }); // tests
console.log("real clock:", realChecker(weekend)); // varies with the clock
console.log("fixed clock:", fixedChecker(weekend));
