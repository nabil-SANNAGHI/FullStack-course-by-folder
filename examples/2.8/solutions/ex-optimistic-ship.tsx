// file: examples/2.8/solutions/ex-optimistic-ship.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, startTransition, useOptimistic, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi, type Order } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

// Stands in for a ship request; the carrier refuses A-1002.
async function shipOrder(id: string): Promise<void> {
  await sleep(50);
  if (id === "A-1002") throw new Error("carrier unavailable");
}

const shipped = (list: Order[], id: string): Order[] =>
  list.map((o) => (o.id === id ? { ...o, status: "shipped" } : o));

function OrderTable({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [errors, setErrors] = useState<Record<string, string>>({}); // keyed by id
  // Reducer `shipped`: React re-runs it on the latest `orders` while pending.
  const [shown, markShipped] = useOptimistic(orders, shipped);

  async function ship(formData: FormData) {
    const id = String(formData.get("id"));
    markShipped(id);
    try {
      await shipOrder(id);
      startTransition(() => {
        setOrders((all) => shipped(all, id));
        setErrors(({ [id]: _old, ...rest }) => rest);
      });
    } catch (error) {
      const message = `Not shipped: ${(error as Error).message}`;
      startTransition(() => setErrors((all) => ({ ...all, [id]: message })));
    }
  }

  console.log(`render: ${shown.map((o) =>
    `${o.id} ${o.status}${errors[o.id] ? ` (${errors[o.id]})` : ""}`).join(", ")}`);
  return (
    <ul>
      {shown.map((o) => (
        <li key={o.id}>
          <form action={ship}>
            <input type="hidden" name="id" value={o.id} />
            {o.id} {o.status}
            <button disabled={o.status === "shipped"}>Ship</button>
            {errors[o.id] && <span>{errors[o.id]}</span>}
          </form>
        </li>
      ))}
    </ul>
  );
}

const orders = await api.getOrders("acme-us");
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderTable initialOrders={orders} />)); // no <StrictMode>
const buttons = [...container.querySelectorAll("button")];
await act(async () => {
  for (const button of buttons) button.click(); // both rows, same task
  await sleep(150);
});
console.log(`screen: ${[...container.querySelectorAll("li")]
  .map((li) => li.textContent).join(" | ")}`);
await act(() => root.unmount());
await cleanup();
