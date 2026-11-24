// file: examples/2.8/onsubmit-status.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, startTransition, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending, data } = useFormStatus();
  console.log(`  SubmitButton: pending ${pending}, qty ${data?.get("qty") ?? null}`);
  return <button disabled={pending}>{pending ? "Saving..." : "Save"}</button>;
}

// What if (b): no action prop; onSubmit starts the transition by hand.
function ManualForm() {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      await sleep(50);
      console.log(`  saved qty ${String(formData.get("qty"))}`);
    });
  }
  return (
    <form onSubmit={onSubmit}>
      <input name="qty" defaultValue="3" />
      <SubmitButton />
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<ManualForm />));
await act(async () => {
  container.querySelector("button")?.click();
  await sleep(100);
});
console.log(`field after: "${container.querySelector("input")?.value}"`);
await act(() => root.unmount());
await cleanup();
