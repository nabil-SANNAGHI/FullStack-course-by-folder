// file: examples/2.8/optimistic-notes.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, startTransition, useActionState, useEffect, useOptimistic, useState }
  from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });
type Line = { text: string; sending: boolean };

// Lets the run add a colleague's note from outside, as a live update would.
const colleague = { push: (_text: string): void => undefined };

function OrderNotes({ orderId }: { orderId: string }) {
  const [notes, setNotes] = useState<Line[]>([]);
  // Reducer form: React re-runs it on top of the latest `notes` while pending.
  const [shown, addOptimisticNote] = useOptimistic(notes,
    (current: Line[], text: string) => [...current, { text, sending: true }]);

  const [error, submitNote] = useActionState(
    async (_previous: string | null, formData: FormData) => {
      const text = String(formData.get("text"));
      addOptimisticNote(text);
      try {
        await api.addNote("acme-us", { orderId, text, draft: false });
      } catch {
        return `Not saved: "${text}"`; // known failure: state
      }
      startTransition(() => setNotes((n) => [...n, { text, sending: false }]));
      return null;
    }, null);

  useEffect(() => {
    colleague.push = (text) => setNotes((n) => [...n, { text, sending: false }]);
  }, []);

  const list = shown.map((n) => (n.sending ? `${n.text} (Sending...)` : n.text));
  console.log(`  render: [${list.join(", ")}]${error === null ? "" : ` ${error}`}`);
  return (
    <form action={submitNote}>
      <ul>{list.map((line) => <li key={line}>{line}</li>)}</ul>
      <label>
        Note <input name="text" />
      </label>
      <button>Add note</button>
      {error !== null && <p>{error}</p>}
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderNotes orderId="A-1001" />));
const input = container.querySelector("input");
const button = container.querySelector("button");
if (input === null || button === null) throw new Error("form not rendered");

async function submit(text: string, colleagueNote?: string) {
  input!.value = text;
  await act(async () => {
    button!.click();
    await sleep(20);
    if (colleagueNote !== undefined) colleague.push(colleagueNote); // what-if (c)
    await sleep(100);
  });
}

console.log('add "Gift wrap"');
await submit("Gift wrap");
console.log('add "Leave at door", the server fails');
api.failNext(1);
await submit("Leave at door");
console.log('(c) add "Call first" while a colleague adds "Fragile"');
await submit("Call first", "Fragile");
await act(() => root.unmount());
await cleanup();
