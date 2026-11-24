// file: examples/2.8/solutions/ex-submit-button.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";

// A child of the <form>: useFormStatus reads that parent form's submission.
function SubmitButton() {
  const { pending } = useFormStatus();
  const label = pending ? "Saving..." : "Save";
  console.log(`render: ${label} disabled=${pending}`);
  return <button disabled={pending}>{label}</button>;
}

async function save(formData: FormData) {
  await sleep(50); // a slow server
  console.log(`saved: ${String(formData.get("title"))}`);
}

function NoteForm() {
  return (
    <form action={save}>
      <label>
        Title <input name="title" defaultValue="Gift wrap" />
      </label>
      <SubmitButton />
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<NoteForm />)); // no <StrictMode>
const button = container.querySelector("button");
if (button === null) throw new Error("form not rendered");
await act(async () => {
  button.click();
  await sleep(100);
});
await act(() => root.unmount());
await cleanup();
