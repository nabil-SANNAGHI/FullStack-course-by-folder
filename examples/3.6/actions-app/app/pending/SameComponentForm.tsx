// file: examples/3.6/actions-app/app/pending/SameComponentForm.tsx
"use client";

import { useFormStatus } from "react-dom";
import { slowAdd } from "./pending-actions";

// The mistake: the hook runs in the component that renders the <form>.
export function SameComponentForm() {
  const { pending } = useFormStatus();
  return (
    <form action={slowAdd} id="same">
      <input name="sku" defaultValue="MUG-02" />
      <button type="submit" disabled={pending}>
        {pending ? "Adding..." : "Add (hook in the form's component)"}
      </button>
    </form>
  );
}
