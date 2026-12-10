// file: acme-orders/src/domain/ids.mts
// Branded ids (Section 1.10.8): a TenantId, an OrderId and a Sku are all text at run
// time and different types for the compiler, so a swapped argument no longer compiles.
// One generic Brand type (Section 1.11.9) replaces three near-identical types, and
// makeId below is the only place in the project that uses `as` to make a brand
// (Section 1.10.6). Each id checks the text first. The checks are deliberately loose:
// they catch blank, padded and absurdly long input, nothing more. Format rules belong
// to a schema at the boundary (Section 1.12.9).
import { ValidationError } from "#lib/errors.mts";

// Base is the underlying type, Name the label that makes the brand unique.
export type Brand<Base, Name extends string> = Base & { readonly __brand: Name };

export type TenantId = Brand<string, "TenantId">;
export type OrderId = Brand<string, "OrderId">;
export type Sku = Brand<string, "Sku">;

const MAX_LENGTH = 64;

// Returns a function that checks the text, then stamps the brand named by the type
// argument. The label only appears in the error message.
function makeId<Name extends string>(
  label: string,
): (raw: string) => Brand<string, Name> {
  return (raw) => {
    if (raw === "" || raw.trim() !== raw || raw.length > MAX_LENGTH) {
      throw new ValidationError(
        `${label} must be 1-${MAX_LENGTH} characters without leading or trailing ` +
          `spaces, got ${JSON.stringify(raw)}`,
      );
    }
    return raw as Brand<string, Name>;
  };
}

export const tenantId = makeId<"TenantId">("tenant id");
export const orderId = makeId<"OrderId">("order id");
export const sku = makeId<"Sku">("sku");
