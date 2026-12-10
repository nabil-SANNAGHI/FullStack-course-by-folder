// file: examples/1.12/solutions/ex-legacy-types/inventory.d.mts
export function stockOf(sku: string): number | undefined;
export function isSku(text: unknown): text is string;
export function assertSku(text: unknown): asserts text is string;
export function reserve(sku: string, quantity: number): void;
