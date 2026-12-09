// file: acme-orders/src/domain/ids.mts
// Branded ids (Section 1.10.8): a TenantId, an OrderId and a Sku are all text at run
// time and different types for the compiler, so a swapped argument no longer compiles.
// The three functions below are the only places in the project that use `as` to make
// a brand (Section 1.10.6). Each checks the text first. The checks are deliberately
// loose: they catch blank, padded and absurdly long input, nothing more. Format rules
// belong to a schema at the boundary (Chapter 1.12), and Chapter 1.11 replaces the
// three near-identical types with one helper.
import { ValidationError } from "#lib/errors.mts";

export type TenantId = string & { readonly __brand: "TenantId" };
export type OrderId = string & { readonly __brand: "OrderId" };
export type Sku = string & { readonly __brand: "Sku" };

const MAX_LENGTH = 64;

// Returns the text itself or throws; the callers stamp the brand.
function checked(label: string, raw: string): string {
  if (raw === "" || raw.trim() !== raw || raw.length > MAX_LENGTH) {
    throw new ValidationError(
      `${label} must be 1-${MAX_LENGTH} characters without leading or trailing ` +
        `spaces, got ${JSON.stringify(raw)}`,
    );
  }
  return raw;
}

export function tenantId(raw: string): TenantId {
  return checked("tenant id", raw) as TenantId;
}

export function orderId(raw: string): OrderId {
  return checked("order id", raw) as OrderId;
}

export function sku(raw: string): Sku {
  return checked("sku", raw) as Sku;
}
