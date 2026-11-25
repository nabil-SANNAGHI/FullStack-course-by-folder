// file: examples/2.10/audit/CheckoutForm.tsx
import { useState } from "react";

export function CheckoutForm({ submit }: { submit: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    setBusy(true);
    try {
      await submit();
    } finally {
      setBusy(false); // re-enable the button even when submit fails
    }
  };
  return <button disabled={busy} onClick={onClick}>Place order</button>;
}
