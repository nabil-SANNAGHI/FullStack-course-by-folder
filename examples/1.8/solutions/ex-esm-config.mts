// file: examples/1.8/solutions/ex-esm-config.mts
// Solution to "Guided: CommonJS habits" (Section 1.8.10). The import attribute loads
// the JSON as a module: no require, no __dirname, and the path is relative to this
// file. The data file stays in exercises/.
import defaults from "../exercises/tenant-defaults.json" with { type: "json" };

export interface TenantDefaults {
  readonly currency: string;
  readonly taxRateBps: number; // basis points: 1900 = 19%
}

// TypeScript takes the JSON's type from the file, so no runtime checks are needed.
export function tenantDefaults(): TenantDefaults {
  return { currency: defaults.currency, taxRateBps: defaults.taxRateBps };
}
