// file: examples/2.8/submit-button.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";

// Reads the status of the nearest parent <form>; no props needed.
function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  console.log(`  SubmitButton: pending ${pending}`);
  return <button disabled={pending}>{pending ? "Placing..." : label}</button>;
}

async function placeOrder(formData: FormData) {
  await sleep(50); // a slow server
  console.log(`  action done: ${String(formData.get("customer"))}`);
}

function CheckoutForm() {
  console.log("  CheckoutForm: render");
  return (
    <form action={placeOrder}>
      <input name="customer" defaultValue="Ada" />
      <SubmitButton label="Place order" />
    </form>
  );
}

// What if (a): the hook is called in the component that renders the <form>.
function SameComponentForm() {
  const { pending } = useFormStatus();
  console.log(`  SameComponentForm: pending ${pending}`);
  return (
    <form action={placeOrder}>
      <input name="customer" defaultValue="Ada" />
      <button disabled={pending}>{pending ? "Placing..." : "Place order"}</button>
    </form>
  );
}

for (const [title, form] of [["child", <CheckoutForm />],
  ["(a) same component", <SameComponentForm />]] as const) {
  console.log(title);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(form));
  const button = container.querySelector("button");
  if (button === null) throw new Error("form not rendered");
  await act(async () => {
    button.click();
    await sleep(10);
    console.log(`  screen while pending: ${container.textContent}`);
    await sleep(100);
  });
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
