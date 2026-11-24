// file: examples/2.8/quiz/q5-optimistic.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, startTransition, useOptimistic, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });
api.failNext(1);

function ShipButton() {
  const [status, setStatus] = useState("placed");
  const [error, setError] = useState("");
  const [shown, setShown] = useOptimistic(status);
  console.log(`render: shown ${shown}, status ${status}${error && `, ${error}`}`);

  async function ship() {
    setShown("shipped");
    try {
      await api.getOrder("acme-us", "A-1001"); // stands in for a ship request
      startTransition(() => setStatus("shipped"));
    } catch {
      startTransition(() => setError("not shipped"));
    }
  }
  return (
    <form action={ship}>
      <button>Ship</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<ShipButton />)); // no <StrictMode>
const button = container.querySelector("button");
if (button === null) throw new Error("form not rendered");
await act(async () => {
  button.click();
  await sleep(100);
});
await act(() => root.unmount());
await cleanup();
