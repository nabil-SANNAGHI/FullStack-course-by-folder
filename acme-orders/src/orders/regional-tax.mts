// file: acme-orders/src/orders/regional-tax.mts
// The one consumer of the legacy tax module (Section 1.12.5). The region arrives as
// plain text, so the guard narrows `string` to `Region` before the rate is read. The
// rounding is taxOf's (Section 1.4.5). Internal: src/index.mts does not export it.
import { taxOf } from "../domain/money.mts";
import type { Money } from "../domain/money.mts";
import { isRegion, rateBps } from "../legacy/tax-rates.mjs";
import { ValidationError } from "#lib/errors.mts";
import { err, ok } from "#lib/result.mts";
import type { Result } from "#lib/result.mts";

export function taxForRegion(
  net: Money,
  region: string,
): Result<Money, ValidationError> {
  if (!isRegion(region)) {
    return err(new ValidationError(`unknown tax region: ${JSON.stringify(region)}`));
  }
  return ok(taxOf(net, rateBps(region))); // region is a Region here
}
