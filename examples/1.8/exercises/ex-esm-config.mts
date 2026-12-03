// file: examples/1.8/exercises/ex-esm-config.mts
// Starter for the exercise "Guided: CommonJS habits" (Section 1.8.10). Copy this
// file to examples/1.8/solutions/ex-esm-config.mts and fix it there.

interface TenantDefaults {
  readonly currency: string;
  readonly taxRateBps: number; // basis points: 1900 = 19%
}

function tenantDefaults(): TenantDefaults {
  // Old CommonJS habits: tsc is silent, because @types/node declares both globals.
  const file = __dirname + "/tenant-defaults.json"; // __dirname: this file's folder
  const raw: unknown = require(file);
  if (typeof raw !== "object" || raw === null) throw new TypeError("not an object");
  const currency = "currency" in raw ? raw.currency : undefined;
  const taxRateBps = "taxRateBps" in raw ? raw.taxRateBps : undefined;
  if (typeof currency !== "string" || typeof taxRateBps !== "number") {
    throw new TypeError("tenant defaults need currency and taxRateBps");
  }
  return { currency, taxRateBps };
}

try {
  console.log(tenantDefaults());
} catch (error) {
  console.log("failed:", String(error)); // String(): no machine-specific stack trace
}
