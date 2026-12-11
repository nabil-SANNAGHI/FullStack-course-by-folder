// file: examples/3.6/exercises/ex-pending.tsx
// Starter for the exercise "Challenge: pending button" (Section 3.6.13).
"use client";

import type { ReactElement } from "react";
import { useFormStatus } from "react-dom";

export interface NoteFormProps {
  action: (formData: FormData) => Promise<void>;
}

// Bug: the hook runs in the same component that renders the <form> (Section 3.6.6).
export function NoteForm({ action }: NoteFormProps): ReactElement {
  const { pending } = useFormStatus();
  return (
    <form action={action}>
      <input name="title" defaultValue="Gift wrap" />
      <button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
