// file: examples/2.3/mutation-bug.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

const seen: (readonly string[])[] = []; // demo only: the array each render received

// Broken: push changes the array in place, then hands React the same reference.
function MutatingNotes() {
  const [notes, setNotes] = useState(["Gift wrap"]);
  const [refreshes, setRefreshes] = useState(0);
  seen.push(notes);
  function handleAdd() {
    notes.push("Leave at door");
    setNotes(notes);
  }
  return (
    <>
      <button onClick={handleAdd}>Add</button>
      <button onClick={() => setRefreshes((r) => r + 1)}>Refresh {refreshes}</button>
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </>
  );
}

// Fixed: a new array that contains the old items plus the new one.
function CopyingNotes() {
  const [notes, setNotes] = useState(["Gift wrap"]);
  const [refreshes, setRefreshes] = useState(0);
  seen.push(notes);
  function handleAdd() {
    setNotes([...notes, "Leave at door"]);
  }
  return (
    <>
      <button onClick={handleAdd}>Add</button>
      <button onClick={() => setRefreshes((r) => r + 1)}>Refresh {refreshes}</button>
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </>
  );
}

for (const Notes of [MutatingNotes, CopyingNotes]) {
  seen.length = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Notes />)); // no <StrictMode>
  const [add, refresh] = container.querySelectorAll("button");
  if (add === undefined || refresh === undefined) throw new Error("buttons missing");
  const items = () => container.querySelectorAll("li").length;
  console.log(`${Notes.name}:`);
  await act(() => add.click());
  console.log(`  after Add:     ${items()} item(s) on screen, ${seen.length} render(s)`);
  await act(() => refresh.click());
  console.log(`  after Refresh: ${items()} item(s) on screen, ${seen.length} render(s)`);
  console.log(`  first render's array now: ${JSON.stringify(seen[0])}`);
  await act(() => root.unmount());
}
await cleanup();
