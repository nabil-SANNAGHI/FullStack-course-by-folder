// file: examples/2.3/clinic-uncontrolled-switch.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Draft = { note?: string };

// Broken: `note` starts undefined, so the first render passes value={undefined}.
function NoteBroken() {
  const [draft, setDraft] = useState<Draft>({});
  const save = (note: string) => setDraft({ note });
  return <input value={draft.note} onChange={(e) => save(e.target.value)} />;
}

// Fixed: `note` starts as "", so the field is controlled from the first render.
function Note() {
  const [draft, setDraft] = useState({ note: "" });
  const save = (note: string) => setDraft({ note });
  return <input value={draft.note} onChange={(e) => save(e.target.value)} />;
}

for (const Field of [NoteBroken, Note]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Field />)); // no <StrictMode>
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  await act(() => type(input, "Gift wrap"));
  console.log(`${Field.name}: field shows "${input.value}"`);
  await act(() => root.unmount());
}
await cleanup();
