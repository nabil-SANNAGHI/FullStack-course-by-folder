// file: examples/2.9/solutions/ex-notes-store.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { StateStorage } from "zustand/middleware";
import { createNotesStore, notesKey } from "./ex-notes-store.ts";

// An in-memory storage: no DOM needed, and every test starts empty.
function memoryStorage(seed: Record<string, string> = {}) {
  const items = new Map(Object.entries(seed));
  const storage: StateStorage = {
    getItem: (name) => items.get(name) ?? null,
    setItem: (name, value) => void items.set(name, value),
    removeItem: (name) => void items.delete(name),
  };
  return { items, storage };
}

test("corrupt JSON gives an empty list", () => {
  const { storage } = memoryStorage({ [notesKey]: "{" });
  assert.deepEqual(createNotesStore(() => storage).getState().notes, []);
});

test("a saved value with the wrong shape is ignored", () => {
  const raw = JSON.stringify({ state: { notes: [{ id: 1 }] }, version: 0 }); // no text
  const { storage } = memoryStorage({ [notesKey]: raw });
  assert.deepEqual(createNotesStore(() => storage).getState().notes, []);
});

test("notes round-trip; the draft is not saved", () => {
  const { items, storage } = memoryStorage();
  const store = createNotesStore(() => storage);
  store.getState().add("Gift wrap");
  store.setState({ draft: "half a sente" });
  assert.equal(items.get(notesKey),
    '{"state":{"notes":[{"id":1,"text":"Gift wrap"}]},"version":0}');
  const reloaded = createNotesStore(() => storage); // like a reload
  assert.deepEqual(reloaded.getState().notes, [{ id: 1, text: "Gift wrap" }]);
  assert.equal(reloaded.getState().draft, "");
});
