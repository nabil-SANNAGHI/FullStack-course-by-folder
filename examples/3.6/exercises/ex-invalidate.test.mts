// file: examples/3.6/exercises/ex-invalidate.test.mts
// Your file:  node --test examples/3.6/exercises/ex-invalidate.test.mts
// Solution:   SOLUTION=1 node --test examples/3.6/exercises/ex-invalidate.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Store } from "./ex-invalidate.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { createActions } = (await import(
  `${target}/ex-invalidate.mts`
)) as typeof import("./ex-invalidate.mts");

// Records each call with a snapshot of the store taken at the moment of the call.
function setup() {
  const store: Store = { price: 100, note: "" };
  const calls: string[] = [];
  const record = (call: string): void => {
    calls.push(`${call} (price ${store.price}, note "${store.note}")`);
  };
  const next = {
    updateTag: (tag: string) => record(`updateTag(${tag})`),
    revalidatePath: (path: string) => record(`revalidatePath(${path})`),
    refresh: () => record("refresh()"),
  };
  return { store, calls, actions: createActions(store, next) };
}

function form(name: string, value: string): FormData {
  const data = new FormData();
  data.set(name, value);
  return data;
}

test("raising the price expires the price tag, after the write", async () => {
  const { calls, actions } = setup();
  await actions.raisePriceAction(form("cents", "50"));
  assert.deepEqual(calls, [`updateTag(price) (price 150, note "")`]);
});

test("saving the note refreshes the screen and touches no cache", async () => {
  const { calls, actions } = setup();
  await actions.saveNoteAction(form("note", "gift wrap"));
  assert.deepEqual(calls, [`refresh() (price 100, note "gift wrap")`]);
});
