// file: examples/3.6/solutions/ex-pending.tsx
"use client";

import type { ReactElement } from "react";
import { useFormStatus } from "react-dom";

export interface NoteFormProps {
  action: (formData: FormData) => Promise<void>;
}

// The hook runs in a child of the <form>, which is where it reads the status from.
function SaveButton(): ReactElement {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Save"}
    </button>
  );
}

export function NoteForm({ action }: NoteFormProps): ReactElement {
  return (
    <form action={action}>
      <input name="title" defaultValue="Gift wrap" />
      <SaveButton />
    </form>
  );
}
