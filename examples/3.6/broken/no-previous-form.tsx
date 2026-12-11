// file: examples/3.6/broken/no-previous-form.tsx
"use client";

import { useActionState } from "react";
import { initialLineState } from "../actions-app/app/validate/schema";
import { addLineBroken } from "./no-previous-actions";

export function BrokenForm() {
  const [state, formAction] = useActionState(addLineBroken, initialLineState);
  return (
    <form action={formAction}>
      <input name="sku" defaultValue="MUG-01" />
      <button type="submit">Add line</button>
      <p>{state.status}</p>
    </form>
  );
}
