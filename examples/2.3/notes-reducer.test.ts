// file: examples/2.3/notes-reducer.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createNotes, MAX_NOTE_LENGTH, notesReducer } from "./notes-reducer.ts";
import type { Note, NotesState } from "./notes-reducer.ts";

// Freezes the state, its array and every note, so any mutation throws a TypeError.
function frozen(state: NotesState): NotesState {
  state.notes.forEach((note) => Object.freeze(note));
  Object.freeze(state.notes);
  return Object.freeze(state);
}

test("added appends a trimmed note with the next id", () => {
  const state = frozen(createNotes(["Gift wrap"]));
  const next = notesReducer(state, { type: "added", text: "  Leave at door " });
  assert.deepEqual(next.notes.map((n) => [n.id, n.text]), [
    [1, "Gift wrap"],
    [2, "Leave at door"],
  ]);
  assert.equal(next.nextId, 3);
});

test("blank or too long text returns the same state object", () => {
  const state = frozen(createNotes(["Gift wrap"]));
  assert.equal(notesReducer(state, { type: "added", text: "   " }), state);
  const long = "x".repeat(MAX_NOTE_LENGTH + 1);
  assert.equal(notesReducer(state, { type: "added", text: long }), state);
});

test("toggled copies the changed note and shares the others", () => {
  const state = frozen(createNotes(["Gift wrap", "Fragile"]));
  const next = notesReducer(state, { type: "toggled", id: 1 });
  assert.equal(next.notes[0]?.done, true);
  assert.notEqual(next.notes[0], state.notes[0]);
  assert.equal(next.notes[1], state.notes[1]);
});

test("removed filters the note out", () => {
  const state = frozen(createNotes(["Gift wrap", "Fragile"]));
  const next = notesReducer(state, { type: "removed", id: 1 });
  assert.deepEqual(next.notes.map((n) => n.text), ["Fragile"]);
});

test("frozen state makes a mutating reducer throw", () => {
  const state = frozen(createNotes(["Gift wrap"]));
  const note: Note = { id: 2, text: "Fragile", done: false };
  const mutate = () => (state.notes as Note[]).push(note); // what a mutating reducer does
  assert.throws(mutate, TypeError);
});
