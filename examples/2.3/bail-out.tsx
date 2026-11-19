// file: examples/2.3/bail-out.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

let filterRenders = 0; // demo only: render counters
let listRenders = 0;

function OrderList({ status }: { status: string }) {
  listRenders += 1;
  return <ul data-status={status} />;
}

function OrderFilter() {
  const [status, setStatus] = useState("all");
  filterRenders += 1;
  return (
    <>
      <button onClick={() => setStatus("all")}>all</button>
      <button onClick={() => setStatus("paid")}>paid</button>
      <OrderList status={status} />
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<OrderFilter />)); // no <StrictMode>
const buttons = [...container.querySelectorAll("button")];

async function press(label: string) {
  const button = buttons.find((b) => b.textContent === label);
  if (button === undefined) throw new Error(`no ${label} button`);
  const before = [filterRenders, listRenders];
  await act(() => button.click());
  const filter = filterRenders - (before[0] ?? 0);
  const list = listRenders - (before[1] ?? 0);
  console.log(`click ${label.padEnd(4)} -> OrderFilter +${filter}, OrderList +${list}`);
}

await press("all"); // same value as the current state
await press("paid"); // new value
await press("paid"); // same value again
await press("paid"); // and again
await act(() => root.unmount());
await cleanup();
