// file: examples/2.8/quiz/q1-reset.tsx
import { cleanup, sleep, type } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

async function save(formData: FormData) {
  await sleep(20);
  const [customer, qty] = [formData.get("customer"), formData.get("qty")];
  console.log(`saved: ${String(customer)} x ${String(qty)}`);
}

function OrderForm() {
  const [customer, setCustomer] = useState("Ada");
  return (
    <form action={save}>
      <input name="customer" value={customer}
        onChange={(e) => setCustomer(e.target.value)} />
      <input name="qty" defaultValue="1" />
      <button>Save</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderForm />)); // no <StrictMode>
const [customer, qty] = [...container.querySelectorAll("input")];
const button = container.querySelector("button");
if (customer === undefined || qty === undefined || button === null) throw new Error();
await act(() => type(customer, "Grace")); // controlled: through React state
qty.value = "3"; // uncontrolled: the DOM holds the value
await act(async () => {
  button.click();
  await sleep(100);
});
console.log(`after: customer "${customer.value}", qty "${qty.value}"`);
await act(() => root.unmount());
await cleanup();
