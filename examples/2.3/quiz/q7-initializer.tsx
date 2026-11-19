// file: examples/2.3/quiz/q7-initializer.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

let calls = 0; // demo only: counts calls to the initial-value function
function loadDraft(): string {
  calls += 1;
  return "gift wrap";
}

function Eager() {
  const [n, setN] = useState(0);
  const [draft] = useState(loadDraft());
  return <button onClick={() => setN(n + 1)}>{draft}</button>;
}

function Lazy() {
  const [n, setN] = useState(0);
  const [draft] = useState(loadDraft);
  return <button onClick={() => setN(n + 1)}>{draft}</button>;
}

for (const Component of [Eager, Lazy]) {
  calls = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component />)); // no <StrictMode>
  const button = container.querySelector("button");
  if (button === null) throw new Error("no button rendered");
  for (let i = 0; i < 3; i++) await act(() => button.click());
  console.log(`${Component.name} initializer calls: ${calls}`);
  await act(() => root.unmount());
}
await cleanup();
