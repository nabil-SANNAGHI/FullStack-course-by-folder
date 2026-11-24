// file: examples/2.8/quantity-action.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useActionState } from "react";
import { createRoot } from "react-dom/client";

type CartState = { total: number; error: string | null };

// A reducer action: previous state first, the form's FormData second.
async function addToCart(previous: CartState, formData: FormData): Promise<CartState> {
  const raw = String(formData.get("quantity"));
  console.log(`  action: previous total ${previous.total}, quantity "${raw}"`);
  await sleep(50); // a slow server
  const quantity = Number(raw);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ...previous, error: "Enter a whole number of at least 1." };
  }
  return { total: previous.total + quantity, error: null };
}

function QuantityForm() {
  const [state, dispatchAction, isPending] = useActionState(addToCart, {
    total: 0,
    error: null,
  });
  console.log(`render: isPending ${isPending}, total ${state.total}, ` +
    `error ${state.error}`);
  return (
    <form action={dispatchAction}>
      <label>
        Quantity <input name="quantity" defaultValue="1" />
      </label>
      <button>Add</button>
      {state.error !== null && <p>{state.error}</p>}
      <p>In cart: {state.total}</p>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<QuantityForm />));
const input = container.querySelector("input");
const button = container.querySelector("button");
if (input === null || button === null) throw new Error("form not rendered");

for (const text of ["2", "two"]) {
  console.log(`submit "${text}"`);
  input.value = text;
  await act(async () => {
    button.click();
    await sleep(100);
  });
}
await act(() => root.unmount());
await cleanup();
