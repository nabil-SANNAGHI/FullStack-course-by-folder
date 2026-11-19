// file: examples/2.3/notes-list.tsx
import { cleanup } from "./dom.ts";
import { act, useReducer } from "react";
import { createRoot } from "react-dom/client";
import { createNotes, notesReducer } from "./notes-reducer.ts";
import type { Note, NotesAction, NotesState } from "./notes-reducer.ts";

// Broken: pushes into the current state and returns the same object.
function mutatingReducer(state: NotesState, action: NotesAction): NotesState {
  if (action.type === "added") {
    const notes = state.notes as Note[]; // the cast silences readonly: that is the bug
    notes.push({ id: state.nextId, text: action.text, done: false });
    return state;
  }
  return notesReducer(state, action);
}

type Reducer = (state: NotesState, action: NotesAction) => NotesState;

let renders = 0; // demo only: counts renders
function NotesList({ reducer }: { reducer: Reducer }) {
  const [state, dispatch] = useReducer(reducer, ["Gift wrap"], createNotes);
  renders += 1;
  return (
    <>
      <button onClick={() => dispatch({ type: "added", text: "Leave at door" })}>
        Add
      </button>
      <ul>
        {state.notes.map((note) => (
          <li key={note.id} onClick={() => dispatch({ type: "toggled", id: note.id })}>
            {note.done ? "[x]" : "[ ]"} {note.text}
          </li>
        ))}
      </ul>
    </>
  );
}

for (const reducer of [mutatingReducer, notesReducer]) {
  renders = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<NotesList reducer={reducer} />)); // no <StrictMode>
  const show = (step: string) => {
    const items = [...container.querySelectorAll("li")].map((li) => li.textContent);
    console.log(`  ${step.padEnd(14)} renders: ${renders}  screen: ${items.join(" | ")}`);
  };
  console.log(`${reducer.name}:`);
  show("mount");
  const add = container.querySelector("button");
  if (add === null) throw new Error("no button rendered");
  await act(() => add.click());
  show("click Add");
  const first = container.querySelector("li");
  if (first === null) throw new Error("no note rendered");
  await act(() => first.click());
  show("toggle note 1");
  await act(() => root.unmount());
}
await cleanup();
