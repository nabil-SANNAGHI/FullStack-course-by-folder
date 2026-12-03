// file: examples/1.8/money-kit/src/index.mts
// The package's main entry point, "money-kit" (the "." key of "exports").
import { divideHalfEven } from "#internal/round.mts"; // a private # alias ("imports")

// Tax on a net amount in integer cents; the rate is in basis points (2100 = 21%).
export function taxCents(netCents: number, rateBps: number): number {
  return divideHalfEven(netCents * rateBps, 10_000);
}
