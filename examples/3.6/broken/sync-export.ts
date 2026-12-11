// file: examples/3.6/broken/sync-export.ts
"use server";

export const TAX_RATE = 0.2;

export async function price(cents: number): Promise<number> {
  return Math.round(cents * (1 + TAX_RATE));
}
