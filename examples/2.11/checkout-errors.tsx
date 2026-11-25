// file: examples/2.11/checkout-errors.tsx
import { cleanup } from "./dom.ts";
import { act, useId, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { describeField, getByRole, queryAllByRole } from "./a11y.ts";

type Values = { customer: string; email: string };
type Errors = Partial<Record<keyof Values, string>>;
const labels: Values = { customer: "Customer", email: "E-mail" };

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (values.customer.trim() === "") errors.customer = "Enter a name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) {
    errors.email = "Use the form name@example.com.";
  }
  return errors;
}

type FieldRowProps = { name: keyof Values; type?: string; hint?: string; error?: string };

function FieldRow({ name, type = "text", hint, error }: FieldRowProps) {
  const id = useId(); // one call; suffixes derive the related ids
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ");
  return (
    <p>
      <label htmlFor={id}>{labels[name]}</label>
      <input
        id={id}
        name={name}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {error && <span id={errorId}>{error}</span>}
      {hint && <span id={hintId}>{hint}</span>}
    </p>
  );
}

function Checkout() {
  const [errors, setErrors] = useState<Errors>({});
  const [alert, setAlert] = useState("");
  const [status, setStatus] = useState("");
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      customer: String(data.get("customer")),
      email: String(data.get("email")),
    };
    const found = validate(values);
    const invalid = (Object.keys(found) as (keyof Values)[]).map((key) => labels[key]);
    setErrors(found);
    setAlert(invalid.length > 0 ? `Order not placed. Check: ${invalid.join(", ")}.` : "");
    setStatus(invalid.length > 0 ? "" : "Order placed.");
  }
  // Both live regions are in the first render, empty; only their text changes later.
  return (
    <form aria-label="Checkout" noValidate onSubmit={onSubmit}>
      <FieldRow name="customer" error={errors.customer} />
      <FieldRow name="email" type="email" hint="Receipts go here." error={errors.email} />
      <p role="alert">{alert}</p>
      <p role="status">{status}</p>
      <button type="submit">Place order</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Checkout />));

async function submit(title: string, values: Values) {
  for (const input of container.querySelectorAll("input")) {
    input.value = values[input.name as keyof Values];
  }
  const button = getByRole(container, "button", { name: "Place order" });
  await act(async () => (button as HTMLButtonElement).click());
  console.log(title);
  for (const field of queryAllByRole(container, "textbox")) {
    console.log(`  ${describeField(field)}`);
  }
  for (const role of ["alert", "status"]) {
    console.log(`  ${role}: "${getByRole(container, role).textContent}"`);
  }
}

await submit("invalid submit", { customer: " ", email: "ada@" });
await submit("fixed submit", { customer: "Ada", email: "ada@example.com" });
await act(() => root.unmount());
await cleanup();
