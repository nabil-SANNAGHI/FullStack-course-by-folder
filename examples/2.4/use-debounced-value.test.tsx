// file: examples/2.4/use-debounced-value.test.tsx
import { cleanup, sleep, type } from "./dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useDebouncedValue } from "./use-debounced-value.ts";

// A tiny test component: the hook's result is rendered and every search is recorded.
function OrderSearch({ searches }: { searches: string[] }) {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text, 50);
  useEffect(() => {
    searches.push(query); // stands in for a fetch of matching orders
  }, [query, searches]);
  return (
    <>
      <input aria-label="Search orders" value={text}
        onChange={(event) => setText(event.target.value)} />
      <p>{`query: "${query}"`}</p>
    </>
  );
}

after(cleanup);

test("three fast keystrokes give one search, after the delay", async () => {
  const searches: string[] = [];
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<OrderSearch searches={searches} />));
  const input = container.querySelector("input");
  assert.ok(input);
  for (const text of ["A", "AC", "ACM"]) {
    await act(() => type(input, text)); // each change cancels the pending timer
  }
  await act(() => sleep(20));
  assert.equal(container.querySelector("p")?.textContent, 'query: ""');
  await act(() => sleep(60));
  assert.equal(container.querySelector("p")?.textContent, 'query: "ACM"');
  assert.deepEqual(searches, ["", "ACM"]);
  await act(() => root.unmount());
});
