// file: examples/2.8/quiz/q3-queue.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });
type State = { status: "idle" | "invalid" } | { status: "placed"; orderId: string };
const show = (s: State) => (s.status === "placed" ? `placed ${s.orderId}` : s.status);

async function placeOrder(previous: State, formData: FormData): Promise<State> {
  const customer = String(formData.get("customer"));
  console.log(`action: previous ${show(previous)}, customer "${customer}"`);
  if (customer.length < 2) return { status: "invalid" };
  const input = { customer, productId: "mug", quantity: 1 };
  const order = await api.placeOrder("acme-us", input);
  return { status: "placed", orderId: order.id };
}

function OrderForm() {
  const [state, dispatchAction, isPending] =
    useActionState(placeOrder, { status: "idle" });
  return (
    <form action={dispatchAction}>
      <input name="customer" defaultValue="" />
      <button>Place order</button>
      <p>{isPending ? "pending, " : ""}{show(state)}</p>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderForm />)); // no <StrictMode>
const input = container.querySelector("input");
const button = container.querySelector("button");
if (input === null || button === null) throw new Error("form not rendered");
await act(async () => {
  input.value = "A";
  button.click();
  input.value = "Ada";
  button.click(); // same task: the first submission has not finished
  await sleep(200);
});
console.log(`screen: ${container.querySelector("p")?.textContent}`);
await act(() => root.unmount());
await cleanup();
