// file: examples/3.6/actions-app/app/seam/ReserveButton.tsx
"use client";

import { reserve } from "./seam-actions";

export function ReserveButton({ sku }: { sku: string }) {
  return (
    <form action={reserve}>
      <input type="hidden" name="sku" value={sku} />
      <button type="submit">Reserve {sku}</button>
    </form>
  );
}
