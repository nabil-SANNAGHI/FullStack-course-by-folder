// file: examples/2.8/solutions/ex-address-form.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";
import { z } from "zod";

const addressSchema = z.object({
  street: z.string().trim().min(1, "Enter the street."),
  city: z.string().trim().min(1, "Enter the city."),
  postalCode: z.string().regex(/^\d{5}$/, "Use five digits."),
});

const names = ["street", "city", "postalCode"] as const;
type Values = Partial<Record<(typeof names)[number], string>>;
type State = { values: Values; errors: Values; saved: boolean };

async function saveAddress(_previous: State, formData: FormData): Promise<State> {
  const values = Object.fromEntries(formData) as Values; // text fields only
  const result = addressSchema.safeParse(values);
  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    const errors: Values = {};
    for (const name of names) {
      const messages = fieldErrors[name];
      if (messages !== undefined) errors[name] = messages.join(" ");
    }
    return { values, errors, saved: false }; // the typed values go back to the form
  }
  await sleep(20); // stands in for the save request
  return { values: {}, errors: {}, saved: true };
}

function AddressForm() {
  const [state, dispatchAction] = useActionState(saveAddress,
    { values: {}, errors: {}, saved: false });
  return (
    <form action={dispatchAction}>
      {names.map((name) => (
        <p key={name}>
          <label>
            {name} <input name={name} defaultValue={state.values[name] ?? ""} />
          </label>
          {state.errors[name] && <span>{state.errors[name]}</span>}
        </p>
      ))}
      <button>Save address</button>
      {state.saved && <p>Saved.</p>}
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<AddressForm />)); // no <StrictMode>
const button = container.querySelector("button");
if (button === null) throw new Error("form not rendered");

async function submit(street: string, city: string, postalCode: string) {
  const inputs = [...container.querySelectorAll("input")];
  [street, city, postalCode].forEach((value, i) => {
    const input = inputs[i];
    if (input !== undefined) input.value = value;
  });
  await act(async () => {
    button!.click();
    await sleep(100);
  });
  const shown = [...container.querySelectorAll("input")].map((i) => `"${i.value}"`);
  console.log(`fields: ${shown.join(", ")}`);
  console.log(`errors: ${[...container.querySelectorAll("span")]
    .map((s) => s.textContent).join(" | ") || "none"}`);
  console.log(`saved: ${container.textContent?.includes("Saved.")}`);
}

await submit("Main St 1", "", "123");
await submit("Main St 1", "Springfield", "12345");
await act(() => root.unmount());
await cleanup();
