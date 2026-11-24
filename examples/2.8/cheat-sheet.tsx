// file: examples/2.8/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup, sleep } from "./dom.ts";
import { act, useActionState, useOptimistic, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";
import { z } from "zod";
import { checkoutSchema } from "./checkout-schema.ts"; // one schema: client and server
import { createFakeApi } from "./fake-api.ts";
import { validateForm, type FieldErrors } from "./validate-form.ts"; // Standard Schema

const api = createFakeApi({ latencyMs: 50 });
class ApiError extends Error {} // a failure the user can act on, as an HTTP client's

// The "server" validates again with the same schema, whatever the client sent.
async function serverPlaceOrder(body: unknown): Promise<string> {
  const result = checkoutSchema.safeParse(body); // check success before reading data
  if (!result.success) {
    throw new ApiError(Object.values(z.flattenError(result.error).fieldErrors)
      .flat().join(" "));
  }
  const { customer, productId, quantity } = result.data;
  try {
    return (await api.placeOrder("acme-us", { customer, productId, quantity })).id;
  } catch {
    throw new ApiError("the server is unavailable");
  }
}

type Values = Record<string, string>; // what the user typed, refilled after the reset
type State = // one discriminated union: each branch carries what it renders
  | { status: "idle"; values: Values }
  | { status: "invalid"; values: Values; fieldErrors: FieldErrors }
  | { status: "failed"; values: Values; message: string }
  | { status: "placed"; values: Values; orderId: string };

// useFormStatus reads the PARENT form: call it in a child, never in the form's owner.
function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Placing..." : "Place order"}</button>;
}

const fields = ["customer", "email", "productId", "quantity", "note"] as const;

function CheckoutForm() {
  const [summary, setSummary] = useOptimistic<string | null>(null); // lives one Action
  const inFlight = useRef(false);
  // useActionState: (previousState, FormData) => next state; calls are queued.
  const [state, dispatchAction] = useActionState<State, FormData>(
    async (_previous, formData) => {
      const values = Object.fromEntries(formData) as Values; // fields need a `name`
      try {
        const result = await validateForm(checkoutSchema, formData); // coerces "3"
        if (!result.ok) return { status: "invalid", values, ...result };
        setSummary(`Placing order for ${result.data.customer}...`); // inside the Action
        const orderId = await serverPlaceOrder(result.data);
        return { status: "placed", values: {}, orderId };
      } catch (error) {
        if (!(error instanceof ApiError)) throw error; // a bug: to the error boundary
        return { status: "failed", values, message: error.message }; // known: state
      } finally {
        inFlight.current = false;
      }
    },
    { status: "idle", values: {} },
  );
  // A second click in the same task is queued: `pending` disables too late. Guard in
  // onSubmit; React skips the action of a prevented submit event.
  function guard(event: FormEvent<HTMLFormElement>) {
    if (inFlight.current) event.preventDefault();
    inFlight.current = true;
  }
  const errors = state.status === "invalid" ? state.fieldErrors : {};
  return (
    <form action={dispatchAction} onSubmit={guard}>
      {fields.map((name) => (
        <p key={name}>
          <label>
            {name} <input name={name} defaultValue={state.values[name] ?? ""} />
          </label>
          {errors[name] && <span>{errors[name].join(" ")}</span>}
        </p>
      ))}
      <SubmitButton />
      {summary !== null && <i>{summary}</i>}
      {state.status === "placed" && <b>Order {state.orderId} placed.</b>}
      {state.status === "failed" && <b>Could not place the order: {state.message}</b>}
    </form>
  );
}

// Attached to the document: a detached form runs no Action on click.
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<CheckoutForm />));

// Per snapshot: field values; the button and field errors; then summary and result.
function report(label: string) {
  const inputs = [...container.querySelectorAll("input")];
  const shown = inputs.map((i) => `${i.name}="${i.value}"`).join(" ");
  const errors = [...container.querySelectorAll("span")].map((s) => s.textContent);
  const extra = [...container.querySelectorAll("i, b")].map((e) => e.textContent);
  console.log(`${label} (calls: ${api.log.join(", ") || "none"})\n  ${shown}`);
  const button = container.querySelector("button")?.textContent;
  console.log(`  [${button}] ${errors.join(" | ")}`.trimEnd());
  if (extra.length > 0) console.log(`  ${extra.join(" | ")}`);
  api.log.length = 0;
}
async function submit(label: string, typed: Values, clicks = 1) {
  for (const input of container.querySelectorAll("input")) {
    input.value = typed[input.name] ?? ""; // uncontrolled: set the DOM value directly
  }
  await act(async () => {
    for (let i = 0; i < clicks; i++) container.querySelector("button")?.click();
    await sleep(20);
  });
  report(`${label}, pending`);
  await act(() => sleep(100));
  report(`${label}, settled`);
}

const ada = { customer: " Ada ", email: "ada@example.com", productId: "mug", note: "" };
await submit("invalid", { ...ada, email: "ada@", quantity: "0" });
await submit("double click", { ...ada, quantity: "3" }, 2);
api.failNext(1);
await submit("server fails", { ...ada, quantity: "2" });

await act(() => root.unmount());
await cleanup();
