// file: examples/2.8/clinic-error-keys.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";
import { checkoutSchema } from "./checkout-schema.ts";

const fields = ["customer", "email", "productId", "quantity", "note"] as const;
type Field = (typeof fields)[number];
type Errors = Record<string, string>;

// Broken: the n-th message goes next to the n-th field.
function byIndex(formData: FormData): Errors {
  const result = checkoutSchema.safeParse(Object.fromEntries(formData));
  const errors: Errors = {};
  result.error?.issues.forEach((issue, i) => {
    errors[fields[i] ?? "form"] = issue.message;
  });
  return errors;
}

// Fixed: each message goes to the field its path names.
function byPath(formData: FormData): Errors {
  const result = checkoutSchema.safeParse(Object.fromEntries(formData));
  const errors: Errors = {};
  for (const issue of result.error?.issues ?? []) {
    errors[issue.path.join(".")] = issue.message;
  }
  return errors;
}

function CheckoutForm({ check }: { check: (formData: FormData) => Errors }) {
  const [errors, dispatchAction] = useActionState(
    (_previous: Errors, formData: FormData) => check(formData), {});
  return (
    <form action={dispatchAction}>
      {fields.map((name: Field) => (
        <p key={name}>
          <label>{name} <input name={name} /></label> <span>{errors[name]}</span>
        </p>
      ))}
      <button>Place order</button>
    </form>
  );
}

const valid = { productId: "mug", quantity: "1", note: "" };
for (const check of [byIndex, byPath]) {
  console.log(check.name);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<CheckoutForm check={check} />));
  const attempts = [{ customer: "", email: "ada@" }, { customer: "Ada", email: "ada@" }];
  for (const typed of attempts) {
    const values: Record<string, string> = { ...valid, ...typed };
    for (const input of container.querySelectorAll("input")) {
      input.value = values[input.name] ?? "";
    }
    await act(async () => {
      container.querySelector("button")?.click();
      await sleep(10);
    });
    console.log(`  sent customer "${typed.customer}", email "${typed.email}"`);
    for (const span of container.querySelectorAll("span")) {
      const name = span.parentElement?.querySelector("input")?.name;
      if (span.textContent) console.log(`    next to ${name}: ${span.textContent}`);
    }
  }
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
