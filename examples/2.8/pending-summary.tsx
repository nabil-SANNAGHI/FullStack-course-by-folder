// file: examples/2.8/pending-summary.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

// One shared button for every form: it never receives isPending as a prop.
function SubmitButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? busy : label}</button>;
}

// Reads what is being submitted; checking `pending` narrows `data` to FormData.
function PendingSummary() {
  const status = useFormStatus();
  if (!status.pending) return null;
  return <p>Placing order for {String(status.data.get("customer"))}...</p>;
}

function CheckoutForm() {
  async function placeOrder(formData: FormData) {
    const customer = String(formData.get("customer"));
    await api.placeOrder("acme-us", { customer, productId: "mug", quantity: 1 });
  }
  return (
    <form action={placeOrder}>
      <label>
        Customer <input name="customer" defaultValue="Ada" />
      </label>
      <SubmitButton label="Place order" busy="Placing..." />
      <PendingSummary />
    </form>
  );
}

function NoteForm() {
  async function addNote(formData: FormData) {
    const text = String(formData.get("text"));
    await api.addNote("acme-us", { orderId: "A-1001", text, draft: false });
  }
  return (
    <form action={addNote}>
      <label>
        Note <input name="text" defaultValue="Gift wrap" />
      </label>
      <SubmitButton label="Save note" busy="Saving..." />
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <CheckoutForm />
      <NoteForm />
    </>,
  ));
const [checkoutButton, noteButton] = [...container.querySelectorAll("button")];
if (checkoutButton === undefined || noteButton === undefined) {
  throw new Error("forms not rendered");
}
const forms = () =>
  [...container.querySelectorAll("form")].map((f) => f.textContent).join(" | ");

for (const button of [checkoutButton, noteButton]) {
  await act(async () => {
    button.click();
    await sleep(10);
    console.log(`pending: ${forms()}`);
    await sleep(100);
  });
  console.log(`settled: ${forms()}`);
}
console.log(`calls: ${api.log.join(", ")}`);
await act(() => root.unmount());
await cleanup();
