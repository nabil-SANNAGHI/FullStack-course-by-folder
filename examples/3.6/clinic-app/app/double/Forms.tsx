// file: examples/3.6/clinic-app/app/double/Forms.tsx
"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

type Action = (formData: FormData) => Promise<void>;

export function NaiveForm({ action }: { action: Action }) {
  return (
    <form id="naive" action={action}>
      <button type="submit">Order</button>
    </form>
  );
}

function PendingButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Ordering..." : "Order"}
    </button>
  );
}

export function PendingForm({ action }: { action: Action }) {
  return (
    <form id="pending" action={action}>
      <PendingButton />
    </form>
  );
}

// The id belongs to one intended order: it is minted after hydration and again
// after each completed submit.
export function OnceForm({ action }: { action: Action }) {
  const [requestId, setRequestId] = useState("");
  useEffect(() => setRequestId(crypto.randomUUID()), []);
  async function submit(formData: FormData): Promise<void> {
    await action(formData);
    setRequestId(crypto.randomUUID());
  }
  return (
    <form id="once" action={submit}>
      <input type="hidden" name="requestId" value={requestId} />
      <button type="submit">Order</button>
    </form>
  );
}
