// file: acme-orders/web/src/hooks/useLocalStorageState.test.tsx
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { click, render } from "../../test/render.tsx";
import { useLocalStorageState } from "./useLocalStorageState.ts";

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

// A tiny test component: shows the hook's value, and a click adds one.
function Counter({ storageKey }: { storageKey: string }) {
  const [count, setCount] = useLocalStorageState(storageKey, 0, isCount);
  const add = () => setCount((c) => c + 1);
  return <button onClick={add}>{`${storageKey}=${count}`}</button>;
}

const button = (container: HTMLElement) => {
  const found = container.querySelector("button");
  if (found === null) throw new Error("no button");
  return found;
};

beforeEach(() => localStorage.clear());

test("reads the stored value and writes every update", async () => {
  localStorage.setItem("a", "5");
  const { container, unmount } = await render(<Counter storageKey="a" />);
  assert.equal(button(container).textContent, "a=5");
  await click(button(container));
  assert.equal(localStorage.getItem("a"), "6");
  await unmount();
});

test("corrupt JSON or a value the guard rejects gives the initial value", async () => {
  for (const raw of ['{"cut off', '"five"', "-1"]) {
    localStorage.setItem("a", raw);
    const { container, unmount } = await render(<Counter storageKey="a" />);
    assert.equal(button(container).textContent, "a=0");
    assert.equal(localStorage.getItem("a"), "0"); // the bad data is replaced
    await unmount();
  }
});

test("a key change shows the other key's value and never overwrites it", async () => {
  localStorage.setItem("b", "7");
  const { container, rerender, unmount } = await render(<Counter storageKey="a" />);
  await click(button(container));
  await rerender(<Counter storageKey="b" />);
  assert.equal(button(container).textContent, "b=7");
  assert.deepEqual([localStorage.getItem("a"), localStorage.getItem("b")], ["1", "7"]);
  await click(button(container));
  assert.deepEqual([localStorage.getItem("a"), localStorage.getItem("b")], ["1", "8"]);
  await unmount();
});

test("a failing setItem (quota, storage disabled) does not crash the UI", async (t) => {
  t.mock.method(localStorage, "setItem", () => {
    throw new DOMException("quota exceeded", "QuotaExceededError");
  });
  const { container, unmount } = await render(<Counter storageKey="a" />);
  await click(button(container));
  assert.equal(button(container).textContent, "a=1"); // kept in memory, not saved
  assert.equal(localStorage.getItem("a"), null);
  await unmount();
});
