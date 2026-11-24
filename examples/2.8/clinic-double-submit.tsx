// file: examples/2.8/clinic-double-submit.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useActionState, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { useFormStatus } from "react-dom";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

type Guard = "button only" | "ref in the action" | "ref in onSubmit";

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Placing..." : "Place order"}</button>;
}

function OrderForm({ api, guard }: { api: FakeApi; guard: Guard }) {
  const inFlight = useRef(false);
  const [state, dispatchAction] = useActionState(
    async (previous: string, formData: FormData) => {
      console.log(`  action starts, ref ${inFlight.current}`);
      if (guard === "ref in the action") {
        if (inFlight.current) return previous; // meant to skip the second click
        inFlight.current = true;
      }
      try {
        const customer = String(formData.get("customer"));
        const order = await api.placeOrder("acme-us", { customer, productId: "mug",
          quantity: 1 });
        return `Order ${order.id} placed.`;
      } finally {
        inFlight.current = false;
      }
    },
    "",
  );
  // The fix: runs in the click's own task, before React queues anything.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (guard !== "ref in onSubmit") return;
    if (inFlight.current) event.preventDefault(); // React skips a prevented submit
    inFlight.current = true;
  }
  return (
    <form action={dispatchAction} onSubmit={onSubmit}>
      <label>Customer <input name="customer" defaultValue="Ada" /></label>
      <SubmitButton />
      <p>{state}</p>
    </form>
  );
}

const guards: Guard[] = ["button only", "ref in the action", "ref in onSubmit"];
for (const guard of guards) {
  console.log(guard);
  const api = createFakeApi({ latencyMs: 50 });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<OrderForm api={api} guard={guard} />));
  await act(async () => {
    const button = container.querySelector("button");
    button?.click();
    button?.click(); // a double click: same task, before React re-renders
    await sleep(200);
  });
  console.log(`  ${api.log.join(", ")}; screen: ${container.textContent}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
