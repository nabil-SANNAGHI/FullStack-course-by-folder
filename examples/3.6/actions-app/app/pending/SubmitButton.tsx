// file: examples/3.6/actions-app/app/pending/SubmitButton.tsx
"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ label }: { label: string }) {
  const { pending, data } = useFormStatus();
  const sku = data === null ? "none" : String(data.get("sku"));
  return (
    <button type="submit" disabled={pending} data-sku={sku}>
      {pending ? "Adding..." : label}
    </button>
  );
}
