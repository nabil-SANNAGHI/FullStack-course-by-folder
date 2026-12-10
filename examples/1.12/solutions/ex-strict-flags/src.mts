// file: examples/1.12/solutions/ex-strict-flags/src.mts
// Solution of Guided 1 (Section 1.12.15): every error fixed, no option turned off.
interface Settings {
  theme?: string;
}

export function firstSku(skus: string[]): string | undefined {
  return skus[0];
}

export const settings: Settings = {};

export function errorText(work: () => void): string {
  try {
    work();
    return "ok";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export function double(n: number): number {
  return n * 2;
}

export class Cart {
  readonly owner: string;
  items: string[] = [];

  constructor(owner: string) {
    this.owner = owner;
  }
}

function label(this: { name: string }, prefix: string): string {
  return `${prefix} ${this.name}`;
}
export const ada = label.bind({ name: "Ada" }, "Dr.");
