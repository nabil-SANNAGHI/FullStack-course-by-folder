// file: examples/2.8/reset-loses-input.tsx
import { cleanup } from "./dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";

type BrokenState = { error: string | null };
type FixedState = { error: string | null; email: string };

function check(email: string) {
  return email.includes("@") ? null : "Enter a valid e-mail address.";
}

// Broken: returns only the error, so the automatic reset empties the field.
function brokenAction(_previous: BrokenState, formData: FormData): BrokenState {
  return { error: check(String(formData.get("email"))) };
}
function BrokenForm() {
  const [state, dispatchAction] = useActionState(brokenAction, { error: null });
  return (
    <form action={dispatchAction}>
      <input name="email" defaultValue="" />
      <button>Save</button>
      {state.error}
    </form>
  );
}

// Fixed: returns what was submitted and uses it as the new defaultValue.
function fixedAction(_previous: FixedState, formData: FormData): FixedState {
  const email = String(formData.get("email"));
  return { error: check(email), email };
}
function FixedForm() {
  const [state, dispatchAction] = useActionState(fixedAction, { error: null, email: "" });
  return (
    <form action={dispatchAction}>
      <input name="email" defaultValue={state.email} />
      <button>Save</button>
      {state.error}
    </form>
  );
}

const forms = [
  { title: "broken", form: <BrokenForm /> },
  { title: "fixed", form: <FixedForm /> },
];
for (const { title, form } of forms) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(form));
  const input = container.querySelector("input");
  const button = container.querySelector("button");
  if (input === null || button === null) throw new Error("form not rendered");
  input.value = "ada.example.com";
  await act(() => button.click());
  console.log(`${title}: field "${input.value}", screen "${container.textContent}"`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
