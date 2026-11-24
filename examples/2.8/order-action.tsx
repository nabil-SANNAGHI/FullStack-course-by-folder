// file: examples/2.8/order-action.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Component, useActionState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

type Values = { customer: string; quantity: string };
type FieldErrors = Partial<Record<keyof Values, string>>;
// One result per form, discriminated on status; `values` refills the fields.
type OrderState =
  | { status: "idle"; values: Values }
  | { status: "invalid"; values: Values; fieldErrors: FieldErrors }
  | { status: "failed"; values: Values; message: string }
  | { status: "placed"; values: Values; orderId: string };

const empty: Values = { customer: "", quantity: "1" };
const initial: OrderState = { status: "idle", values: empty };
const describe = (s: OrderState) =>
  s.status === "placed" ? `placed ${s.orderId}` : s.status;

async function placeOrder(previous: OrderState, formData: FormData): Promise<OrderState> {
  const values = {
    customer: String(formData.get("customer")).trim(),
    quantity: String(formData.get("quantity")),
  };
  console.log(`  action: previous ${describe(previous)}, ${JSON.stringify(values)}`);
  const fieldErrors: FieldErrors = {};
  if (values.customer.length < 2) fieldErrors.customer = "Enter the customer's name.";
  const quantity = Number(values.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) fieldErrors.quantity = "At least 1.";
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "invalid", values, fieldErrors };
  }
  try {
    const input = { customer: values.customer, productId: "mug", quantity };
    const order = await api.placeOrder("acme-us", input);
    return { status: "placed", values: empty, orderId: order.id };
  } catch {
    // A known failure is returned as state, so no error boundary is involved.
    return { status: "failed", values, message: "Could not place the order. Try again." };
  }
}

// What if (b): the action throws instead of returning.
async function placeOrderOrThrow(previous: OrderState, formData: FormData) {
  console.log(`  action: previous ${describe(previous)}`);
  const customer = String(formData.get("customer"));
  const input = { customer, productId: "mug", quantity: 1 };
  const order = await api.placeOrder("acme-us", input); // no try/catch
  return { status: "placed", values: empty, orderId: order.id } satisfies OrderState;
}

function OrderForm({ throwing = false }: { throwing?: boolean }) {
  const [state, dispatchAction, isPending] = useActionState<OrderState, FormData>(
    throwing ? placeOrderOrThrow : placeOrder, initial);
  const errors = state.status === "invalid" ? state.fieldErrors : {};
  return (
    <form action={dispatchAction}>
      <label>
        Customer <input name="customer" defaultValue={state.values.customer} />
      </label>
      {errors.customer && <span>{errors.customer}</span>}
      <label>
        Quantity <input name="quantity" defaultValue={state.values.quantity} />
      </label>
      {errors.quantity && <span>{errors.quantity}</span>}
      <button disabled={isPending}>Place order</button>
      {state.status === "failed" && <p>{state.message}</p>}
      {state.status === "placed" && <p>Order {state.orderId} placed.</p>}
    </form>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Something went wrong.</p> : this.props.children;
  }
}

const container = document.body.appendChild(document.createElement("div"));
async function show(title: string, form: ReactNode) {
  console.log(title);
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  boundary caught: ${String(error)}`),
  });
  await act(() => root.render(<Boundary>{form}</Boundary>));
  return root;
}
function fields() {
  const [customer, quantity] = [...container.querySelectorAll("input")];
  const button = container.querySelector("button");
  if (customer === undefined || quantity === undefined || button === null) {
    throw new Error("form not rendered");
  }
  return { customer, quantity, button };
}
async function submit(customer: string, quantity: string, clicks = 1) {
  const form = fields();
  form.customer.value = customer;
  form.quantity.value = quantity;
  await act(async () => {
    for (let i = 0; i < clicks; i++) form.button.click(); // same task
    await sleep(200);
  });
  const values = [...container.querySelectorAll("input")].map((i) => `"${i.value}"`);
  console.log(`  fields: ${values.join(", ") || "none"}; calls: ${api.calls}`);
  console.log(`  screen: ${container.textContent}`);
}

let root = await show("<OrderForm />", <OrderForm />);
await submit("A", "0");
api.failNext(1);
await submit("Ada", "2");
await submit("Ada", "2");
console.log("(a) two clicks in one task");
await submit("Linus", "1", 2);
await act(() => root.unmount());

root = await show("(b) throwing, failNext(1), two clicks", <OrderForm throwing />);
api.failNext(1);
await submit("Grace", "1", 2);
await act(() => root.unmount());
await cleanup();
