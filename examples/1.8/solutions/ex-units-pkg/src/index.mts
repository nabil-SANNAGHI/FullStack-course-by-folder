// file: examples/1.8/solutions/ex-units-pkg/src/index.mts
// The package's main entry point, "units-kit" (exports ".").
import { gramsPer } from "#internal/factors.mts";

export function toGrams(value: number, unit: string): number {
  const factor = gramsPer.get(unit);
  if (factor === undefined) throw new RangeError(`unknown unit: ${unit}`);
  return Math.round(value * factor);
}
