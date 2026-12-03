// file: examples/1.7/exercises/ex-swallowed-error.mts
// Starter for the exercise "Guided: a catch that hides bugs" (Section 1.7.10). Copy
// this file to examples/1.7/solutions/ex-swallowed-error.mts and fix it there.

interface TenantSettings {
  readonly currency: string;
  readonly taxRate: number;
}

const defaults: TenantSettings = { currency: "EUR", taxRate: 0.2 };

function loadTenantSettings(json: string): TenantSettings {
  try {
    // JSON.parse returns any, a type that switches checking off (Chapter 1.10), so
    // TypeScript does not report the typo below: the field is tax, not taxes.
    const raw = JSON.parse(json);
    return { currency: raw.currency, taxRate: raw.taxes.rate };
  } catch {
    // Meant for malformed JSON, but it also hides the typo's TypeError.
    return defaults;
  }
}

const malformed = '{"currency": "USD",'; // the closing brace is missing
const valid = '{"currency": "USD", "tax": {"rate": 0.07}}';
console.log("malformed:", loadTenantSettings(malformed));
console.log("valid:    ", loadTenantSettings(valid));
