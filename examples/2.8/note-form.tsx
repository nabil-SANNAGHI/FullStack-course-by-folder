// file: examples/2.8/note-form.tsx
import { cleanup, sleep, type } from "./dom.ts";
import { act, Component, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

function note(formData: FormData, draft: boolean) {
  console.log(`  entries: ${JSON.stringify([...formData])}`);
  const orderId = String(formData.get("orderId"));
  return { orderId, text: String(formData.get("text")), draft };
}
async function saveNote(formData: FormData) {
  await api.addNote("acme-us", note(formData, false));
}
async function saveDraft(formData: FormData) {
  await api.addNote("acme-us", note(formData, true));
}

// Uncontrolled: no value, no onChange, no preventDefault.
function NoteForm() {
  return (
    <form action={saveNote}>
      <input type="hidden" name="orderId" value="A-1001" />
      <label>
        Note <input name="text" defaultValue="" />
      </label>
      <button name="intent" value="send">Save note</button>
      <button formAction={saveDraft}>Save draft</button>
    </form>
  );
}

// What if (a): the field is controlled.
function ControlledNoteForm() {
  const [text, setText] = useState("");
  return (
    <form action={saveNote}>
      <input type="hidden" name="orderId" value="A-1001" />
      <label>
        Note <input name="text" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button name="intent" value="send">Save note</button>
      <button formAction={saveDraft}>Save draft</button>
    </form>
  );
}

// A minimal error boundary (Section 2.7.3) for what-if (b).
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Could not save the note.</p> : this.props.children;
  }
}

async function run(title: string, form: ReactNode, button: string, text: string,
  controlled = false) {
  console.log(title);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  boundary caught: ${String(error)}`),
  });
  await act(() => root.render(<Boundary>{form}</Boundary>));
  const input = container.querySelector<HTMLInputElement>("input[name=text]");
  const buttons = [...container.querySelectorAll("button")];
  const clicked = buttons.find((b) => b.textContent === button);
  if (input === null || clicked === undefined) throw new Error("form not rendered");
  if (controlled) await act(() => type(input, text)); // React state must see it
  else input.value = text; // uncontrolled: the DOM holds the value
  await act(async () => {
    clicked.click();
    await sleep(100); // the fake API answers after 50 ms
  });
  console.log(`  field: "${input.value}", screen: ${container.textContent}`);
  await act(() => root.unmount());
  container.remove();
}

await run("Save note", <NoteForm />, "Save note", "Fragile");
await run("Save draft", <NoteForm />, "Save draft", "Call first");
await run("(a) controlled", <ControlledNoteForm />, "Save note", "Gift wrap", true);
api.failNext(1);
await run("(b) action throws", <NoteForm />, "Save note", "Leave at door");
for (const call of api.log) console.log(`call: ${call}`);
await cleanup();
