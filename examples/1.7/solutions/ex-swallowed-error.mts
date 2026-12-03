// file: examples/1.7/solutions/ex-swallowed-error.mts
// Solution to "Guided: a catch that hides bugs" (Section 1.7.10). This module
// prints nothing; ex-swallowed-error-demo.mts runs it.

export class ValidationError extends Error {
  name = "ValidationError";
}

export interface TenantSettings {
  readonly currency: string;
  readonly taxRate: number;
}

export function loadTenantSettings(json: string): TenantSettings {
  try {
    // JSON.parse returns any, a type that switches checking off (Chapter 1.10).
    const raw = JSON.parse(json);
    return { currency: raw.currency, taxRate: raw.tax.rate }; // typo fixed: tax
  } catch (error: unknown) {
    // Handle only the failure this catch was written for: malformed JSON.
    if (error instanceof SyntaxError) {
      throw new ValidationError("tenant settings are not valid JSON", { cause: error });
    }
    throw error; // anything else is a bug: rethrow it unchanged
  }
}
