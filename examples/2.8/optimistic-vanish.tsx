// file: examples/2.8/optimistic-vanish.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useOptimistic, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrderNotes() {
  const [notes] = useState(["Gift wrap"]);
  const [shown, addOptimisticNote] = useOptimistic(notes,
    (current: string[], text: string) => [...current, text]);
  console.log(`render: notes [${notes.join(", ")}], shown [${shown.join(", ")}]`);

  async function addNote(formData: FormData) {
    const text = String(formData.get("text"));
    addOptimisticNote(text);
    await api.addNote("acme-us", { orderId: "A-1001", text, draft: false });
    // Mistake: the real `notes` state is never updated after the server saved it.
  }
  return (
    <form action={addNote}>
      <input name="text" defaultValue="Fragile" />
      <button>Add note</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderNotes />));
await act(async () => {
  container.querySelector("button")?.click();
  await sleep(100);
});
console.log(`server log: ${api.log.join("; ")}`);
await act(() => root.unmount());
await cleanup();
