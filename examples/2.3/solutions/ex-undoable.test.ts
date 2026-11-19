// file: examples/2.3/solutions/ex-undoable.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createNotes, notesReducer } from "../notes-reducer.ts";
import { initHistory, undoable } from "./ex-undoable.ts";

const reducer = undoable(notesReducer);
const texts = (h: ReturnType<typeof reducer>) => h.present.notes.map((n) => n.text);

test("undo and redo move between states", () => {
  const start = initHistory(createNotes(["Gift wrap"]));
  const added = reducer(start, { type: "added", text: "Fragile" });
  const undone = reducer(added, { type: "undo" });
  const redone = reducer(undone, { type: "redo" });
  assert.deepEqual(texts(added), ["Gift wrap", "Fragile"]);
  assert.deepEqual(texts(undone), ["Gift wrap"]);
  assert.deepEqual(texts(redone), ["Gift wrap", "Fragile"]);
});

test("no-op actions return the same history object", () => {
  const start = initHistory(createNotes(["Gift wrap"]));
  assert.equal(reducer(start, { type: "undo" }), start);
  assert.equal(reducer(start, { type: "redo" }), start);
  assert.equal(reducer(start, { type: "added", text: "   " }), start); // rejected
});

test("a new action clears the redo stack", () => {
  const start = initHistory(createNotes(["Gift wrap"]));
  const undone = reducer(reducer(start, { type: "added", text: "Fragile" }), {
    type: "undo",
  });
  const branched = reducer(undone, { type: "added", text: "Keep dry" });
  assert.equal(branched.future.length, 0);
  assert.deepEqual(texts(branched), ["Gift wrap", "Keep dry"]);
});
