// file: acme-orders/web/src/checkout/CheckoutForm.tsx
import { startTransition, useActionState, useOptimistic, useRef } from "react";
import type { FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { ApiError } from "../api/client.ts";
import { usePlaceOrder } from "../api/queries.ts";
import type { CartLine } from "../cart/CartLines.tsx";
import type { Money } from "../domain/money.ts";
import { Button } from "../ui/Button.tsx";
import { Field } from "../ui/Field.tsx";
import { checkoutSchema } from "./schema.ts";
import { validateForm } from "./validate.ts";
import type { FieldErrors } from "./validate.ts";

const fields = ["customer", "email", "note"] as const;
type FieldName = (typeof fields)[number];
type Values = Record<FieldName, string>; // what the user typed, to refill after the reset
const labels: Values = { customer: "Customer", email: "E-mail", note: "Note" };
const blank: Values = { customer: "", email: "", note: "" };

export type CheckoutState =
  | { status: "idle"; values: Values }
  | { status: "invalid"; values: Values; fieldErrors: FieldErrors }
  | { status: "failed"; values: Values; message: string }
  | { status: "placed"; values: Values; orderId: string };

const read = (formData: FormData, name: FieldName) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

type CheckoutFormProps = {
  lines: readonly CartLine[];
  estimatedTotal: Money | null; // null: the cart is empty, so there is no form
  onPlaced: () => void; // the cart owns its lines; this form only reports success
};

// A child of the form, so useFormStatus sees the form's submission (Section 2.8.4).
// The design system's Button: type="submit" is explicit, its default is "button".
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? "Placing..." : "Place order"}
    </Button>
  );
}

export function CheckoutForm({ lines, estimatedTotal, onPlaced }: CheckoutFormProps) {
  const placeOrder = usePlaceOrder();
  const [summary, setSummary] = useOptimistic<string | null>(null);
  const inFlight = useRef(false);

  async function checkout(
    _previous: CheckoutState,
    formData: FormData,
  ): Promise<CheckoutState> {
    const values = { ...blank };
    for (const name of fields) values[name] = read(formData, name);
    try {
      const result = await validateForm(checkoutSchema, formData);
      if (!result.ok) {
        return { status: "invalid", values, fieldErrors: result.fieldErrors };
      }
      if (estimatedTotal === null) {
        return { status: "failed", values, message: "the cart is empty" };
      }
      setSummary(`Placing order for ${result.data.customer}...`); // until the Action ends
      const order = await placeOrder.mutateAsync({
        ...result.data,
        lines: lines.map(({ productId, quantity }) => ({ productId, quantity })),
        estimatedTotal, // for the cache's Saving... row only; the server prices it
      });
      // After an await a plain update commits early (Section 2.8.5); in a transition
      // the cart clears in the same commit as the result.
      startTransition(onPlaced);
      return { status: "placed", values: blank, orderId: order.id };
    } catch (error) {
      if (!(error instanceof ApiError)) throw error; // a bug: to the error boundary
      return { status: "failed", values, message: error.message };
    } finally {
      inFlight.current = false;
    }
  }

  const [state, dispatchAction] = useActionState<CheckoutState, FormData>(checkout, {
    status: "idle",
    values: blank,
  });

  // A second click in the same task would be queued and place a second order
  // (Section 2.8.3); `pending` disables the button too late. The ref is set at once,
  // and a prevented submit event makes React skip the action.
  function guard(event: FormEvent<HTMLFormElement>) {
    if (inFlight.current) event.preventDefault();
    inFlight.current = true;
  }

  const errors = state.status === "invalid" ? state.fieldErrors : {};
  return (
    <div className="checkout">
      {estimatedTotal !== null && (
        <form action={dispatchAction} onSubmit={guard}>
          {fields.map((name) => (
            // Field ties the label and the error to the input (Section 2.11.3).
            <Field key={name} label={labels[name]} error={errors[name]?.join(" ")}>
              {(control) => (
                <input {...control} name={name} defaultValue={state.values[name]} />
              )}
            </Field>
          ))}
          <SubmitButton />
        </form>
      )}
      {summary !== null && <p className="summary">{summary}</p>}
      {state.status === "placed" && (
        <p className="placed">Order {state.orderId} placed.</p>
      )}
      {state.status === "failed" && (
        <p role="alert">Could not place the order: {state.message}</p>
      )}
    </div>
  );
}
