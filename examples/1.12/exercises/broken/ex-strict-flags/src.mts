// file: examples/1.12/exercises/broken/ex-strict-flags/src.mts
// Starter for Guided 1 (Section 1.12.11). Six lines fail under the strict family plus
// noUncheckedIndexedAccess and exactOptionalPropertyTypes. Fix the code, not the config.
interface Settings {
  theme?: string;
}

export function firstSku(skus: string[]): string {
  return skus[0];
}

export const settings: Settings = { theme: undefined };

export function errorText(work: () => void): string {
  try {
    work();
    return "ok";
  } catch (error) {
    return error.message;
  }
}

export function double(n) {
  return n * 2;
}

export class Cart {
  owner: string;
  items: string[] = [];
}

function label(this: { name: string }, prefix: string): string {
  return `${prefix} ${this.name}`;
}
export const ada = label.bind({ name: "Ada" }, 42);
