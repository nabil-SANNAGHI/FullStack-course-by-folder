// file: examples/2.4/solutions/ex-storage-sync.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useLocalStorageState } from "./ex-storage-sync.ts";

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

// A tiny test component: shows the hook's key and value.
function Counter({ storageKey }: { storageKey: string }) {
  const [count] = useLocalStorageState(storageKey, 0, isCount);
  return <p>{`${storageKey}=${count}`}</p>;
}

// What another tab does: write the key, then the browser fires "storage" here.
function otherTab(key: string, value: string): void {
  const oldValue = localStorage.getItem(key);
  localStorage.setItem(key, value);
  const init = { key, oldValue, newValue: value, storageArea: localStorage };
  window.dispatchEvent(new StorageEvent("storage", init));
}

beforeEach(() => localStorage.clear());
after(cleanup);

test("follows other tabs' writes to its own key only", async () => {
  const container = document.createElement("div");
  const root = createRoot(container);
  const show = (key: string) => <StrictMode><Counter storageKey={key} /></StrictMode>;
  await act(() => root.render(show("a")));
  assert.equal(container.textContent, "a=0");
  await act(() => otherTab("a", "5"));
  assert.equal(container.textContent, "a=5");
  await act(() => otherTab("b", "9")); // another key: ignored
  assert.equal(container.textContent, "a=5");
  await act(() => otherTab("a", "{bad")); // corrupt: the guard gives the initial value
  assert.equal(container.textContent, "a=0");
  await act(() => root.render(show("b"))); // key change: the listener moves to b
  assert.equal(container.textContent, "b=9");
  await act(() => otherTab("a", "3"));
  assert.equal(container.textContent, "b=9");
  await act(() => root.unmount());
});

test("one listener while mounted, none after unmount", async (t) => {
  let listeners = 0; // demo only: "storage" listeners added minus removed
  const add = window.addEventListener.bind(window);
  const remove = window.removeEventListener.bind(window);
  t.mock.method(window, "addEventListener", (...args: Parameters<typeof add>) => {
    if (args[0] === "storage") listeners += 1;
    add(...args);
  });
  t.mock.method(window, "removeEventListener", (...args: Parameters<typeof remove>) => {
    if (args[0] === "storage") listeners -= 1;
    remove(...args);
  });
  const root = createRoot(document.createElement("div"));
  await act(() => root.render(<StrictMode><Counter storageKey="a" /></StrictMode>));
  assert.equal(listeners, 1); // setup, cleanup, setup
  await act(() => root.render(<StrictMode><Counter storageKey="b" /></StrictMode>));
  assert.equal(listeners, 1);
  await act(() => root.unmount());
  assert.equal(listeners, 0);
});
