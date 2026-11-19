// file: examples/2.3/updater-queue.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { createRoot } from "react-dom/client";

type SetN = Dispatch<SetStateAction<number>>;
type Handler = (n: number, setN: SetN) => void;

const handlers: Record<string, Handler> = {
  "three values": (n, setN) => {
    setN(n + 1);
    setN(n + 1);
    setN(n + 1);
  },
  "three updaters": (_n, setN) => {
    setN((x) => x + 1);
    setN((x) => x + 1);
    setN((x) => x + 1);
  },
  mixed: (n, setN) => {
    setN(n + 5);
    setN((x) => {
      console.log(`  updater received ${x}, returns ${x + 1}`); // demo only
      return x + 1;
    });
    setN(42);
    console.log(`  handler done, n is still ${n}`);
  },
};

function Counter({ onPress }: { onPress: Handler }) {
  const [n, setN] = useState(0);
  console.log(`  render: n = ${n}`); // demo only: logging in render is impure
  return <button onClick={() => onPress(n, setN)}>{n}</button>;
}

for (const [name, handler] of Object.entries(handlers)) {
  console.log(`${name}:`);
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Counter onPress={handler} />)); // no <StrictMode>
  const button = container.querySelector("button");
  if (button === null) throw new Error("no button rendered");
  await act(() => button.click());
  console.log(`  screen after one click: ${button.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
