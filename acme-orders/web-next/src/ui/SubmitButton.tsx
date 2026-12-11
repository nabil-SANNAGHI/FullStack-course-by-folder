"use client";

import { useFormStatus } from "react-dom";

// useFormStatus reads the nearest parent <form>, so the button is its own component.
export function SubmitButton({
  label,
  pendingLabel = "Adding...",
}: {
  label: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
