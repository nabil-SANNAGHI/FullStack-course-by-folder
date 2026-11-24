// file: examples/2.8/validated-action.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";
import { z } from "zod";
import { checkoutSchema } from "./checkout-schema.ts";
import { createFakeApi } from "./fake-api.ts";
import { validateForm, type FieldErrors } from "./validate-form.ts";

const api = createFakeApi({ latencyMs: 50 });

// The "server": it imports the same schema and checks again, whatever the client did.
async function serverPlaceOrder(body: unknown) {
  const result = checkoutSchema.safeParse(body);
  if (!result.success) return { ok: false as const, ...z.flattenError(result.error) };
  const { customer, productId, quantity } = result.data;
  const order = await api.placeOrder("acme-us", { customer, productId, quantity });
  return { ok: true as const, orderId: order.id };
}

type Values = Record<string, string>;
type State =
  | { status: "idle"; values: Values }
  | { status: "invalid"; values: Values; fieldErrors: FieldErrors }
  | { status: "placed"; values: Values; orderId: string };

async function checkout(_previous: State, formData: FormData): Promise<State> {
  const values = Object.fromEntries(formData) as Values; // only text fields here
  const result = await validateForm(checkoutSchema, formData);
  if (!result.ok) return { status: "invalid", values, fieldErrors: result.fieldErrors };
  const answer = await serverPlaceOrder(result.data); // typed: quantity is a number
  if (!answer.ok) return { status: "invalid", values, fieldErrors: answer.fieldErrors };
  return { status: "placed", values: {}, orderId: answer.orderId };
}

const fields = ["customer", "email", "productId", "quantity", "note"] as const;

function CheckoutForm() {
  const [state, dispatchAction] = useActionState<State, FormData>(checkout,
    { status: "idle", values: {} });
  const errors = state.status === "invalid" ? state.fieldErrors : {};
  return (
    <form action={dispatchAction}>
      {fields.map((name) => (
        <p key={name}>
          <label>
            {name} <input name={name} defaultValue={state.values[name] ?? ""} />
          </label>
          {errors[name] && <span className="error">{errors[name].join(" ")}</span>}
        </p>
      ))}
      <button>Place order</button>
      {state.status === "placed" && <p>Order {state.orderId} placed.</p>}
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<CheckoutForm />));

async function submit(title: string, typed: Values) {
  for (const input of container.querySelectorAll("input")) {
    input.value = typed[input.name] ?? "";
  }
  await act(async () => {
    container.querySelector("button")?.click();
    await sleep(100);
  });
  console.log(title);
  for (const p of container.querySelectorAll("p")) {
    if (p.querySelector(".error") || !p.querySelector("input")) {
      console.log(`  ${p.textContent}`);
    }
  }
  const quantity = container.querySelector<HTMLInputElement>("[name=quantity]");
  console.log(`  quantity field after reset: "${quantity?.value}"`);
}

const ada = { customer: "Ada", email: "ada@example.com", productId: "mug", note: "" };
await submit("submit 1", { ...ada, email: "ada@", quantity: "0" });
await submit("submit 2", { ...ada, quantity: "3" });

// What if (c): a script posts straight to the server and skips the form.
console.log("(c) direct call:", await serverPlaceOrder({ ...ada, quantity: "500" }));
console.log(`server log: ${api.log.join("; ")}`);
await act(() => root.unmount());
await cleanup();
